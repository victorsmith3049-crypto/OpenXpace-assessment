from datetime import datetime
from typing import List, Tuple, Optional
from decimal import Decimal
from sqlalchemy import func, or_, and_
from sqlalchemy.orm import Session, joinedload
from sqlalchemy.exc import IntegrityError

from .models import Deal, Tenant, Property, LeaseType
from .schemas import (
    RawDealInput, ImportError, DealsQueryParams, 
    MarketSummaryParams, LeaseTypeBreakdown
)
from .normalize import (
    normalize_size, normalize_rent, normalize_lease_type,
    parse_address, normalize_date, normalize_term_months
)


def get_or_create_tenant(db: Session, name: str) -> Tenant:
    tenant = db.query(Tenant).filter(Tenant.name == name).first()
    if not tenant:
        tenant = Tenant(name=name)
        db.add(tenant)
        db.flush()
    return tenant


def get_or_create_property(
    db: Session, 
    street_address: str, 
    city: str, 
    state: str, 
    zip_code: Optional[str]
) -> Property:
    prop = db.query(Property).filter(
        Property.street_address == street_address,
        Property.city == city,
        Property.state == state
    ).first()
    
    if not prop:
        prop = Property(
            street_address=street_address,
            city=city,
            state=state,
            zip_code=zip_code
        )
        db.add(prop)
        db.flush()
    return prop


def import_deals(
    db: Session, 
    raw_deals: List[RawDealInput]
) -> Tuple[int, int, List[ImportError]]:
    imported = 0
    skipped = 0
    errors: List[ImportError] = []
    
    for idx, raw in enumerate(raw_deals):
        try:
            if not raw.tenant or not raw.tenant.strip():
                errors.append(ImportError(
                    index=idx,
                    error="Missing tenant name",
                    raw_data=raw.model_dump()
                ))
                skipped += 1
                continue
            
            if not raw.address or not raw.address.strip():
                errors.append(ImportError(
                    index=idx,
                    error="Missing address",
                    raw_data=raw.model_dump()
                ))
                skipped += 1
                continue
            
            address_parts = parse_address(raw.address)
            if not address_parts:
                errors.append(ImportError(
                    index=idx,
                    error=f"Could not parse address: {raw.address}",
                    raw_data=raw.model_dump()
                ))
                skipped += 1
                continue
            
            street, city, state, zip_code = address_parts
            
            size_sqft = normalize_size(raw.size)
            if not size_sqft:
                errors.append(ImportError(
                    index=idx,
                    error=f"Invalid size: {raw.size}",
                    raw_data=raw.model_dump()
                ))
                skipped += 1
                continue
            
            rent_psf = normalize_rent(raw.rent, size_sqft)
            if rent_psf is None:
                errors.append(ImportError(
                    index=idx,
                    error=f"Invalid rent format: {raw.rent}",
                    raw_data=raw.model_dump()
                ))
                skipped += 1
                continue
            
            start_date = normalize_date(raw.start_date)
            if not start_date:
                errors.append(ImportError(
                    index=idx,
                    error=f"Invalid start date: {raw.start_date}",
                    raw_data=raw.model_dump()
                ))
                skipped += 1
                continue
            
            lease_type = normalize_lease_type(raw.lease_type)
            term_months = normalize_term_months(raw.term_months)
            
            tenant = get_or_create_tenant(db, raw.tenant.strip())
            property = get_or_create_property(db, street, city, state, zip_code)
            
            existing = db.query(Deal).filter(
                Deal.tenant_id == tenant.id,
                Deal.property_id == property.id,
                Deal.lease_start_date == datetime.strptime(start_date, '%Y-%m-%d').date()
            ).first()
            
            if existing:
                skipped += 1
                continue
            
            deal = Deal(
                tenant_id=tenant.id,
                property_id=property.id,
                size_sqft=size_sqft,
                rent_psf=rent_psf,
                lease_type=lease_type,
                lease_start_date=datetime.strptime(start_date, '%Y-%m-%d').date(),
                term_months=term_months,
                source=raw.source
            )
            db.add(deal)
            imported += 1
            
        except IntegrityError:
            db.rollback()
            skipped += 1
            continue
        except Exception as e:
            errors.append(ImportError(
                index=idx,
                error=str(e),
                raw_data=raw.model_dump()
            ))
            skipped += 1
            continue
    
    db.commit()
    return imported, skipped, errors


def query_deals(
    db: Session, 
    params: DealsQueryParams
) -> Tuple[List[Deal], int]:
    query = db.query(Deal).options(
        joinedload(Deal.tenant),
        joinedload(Deal.property)
    )
    
    if params.city:
        query = query.join(Property).filter(
            func.lower(Property.city) == params.city.lower()
        )
    elif params.state:
        query = query.join(Property).filter(
            func.lower(Property.state) == params.state.lower()
        )
    else:
        query = query.join(Property)
    
    if params.min_sqft:
        query = query.filter(Deal.size_sqft >= params.min_sqft)
    
    if params.max_sqft:
        query = query.filter(Deal.size_sqft <= params.max_sqft)
    
    if params.min_rent_psf:
        query = query.filter(Deal.rent_psf >= params.min_rent_psf)
    
    if params.max_rent_psf:
        query = query.filter(Deal.rent_psf <= params.max_rent_psf)
    
    if params.lease_type:
        query = query.filter(Deal.lease_type == params.lease_type)
    
    if params.search:
        search_term = f"%{params.search.lower()}%"
        query = query.join(Tenant).filter(
            or_(
                func.lower(Tenant.name).like(search_term),
                func.lower(Property.street_address).like(search_term),
                func.lower(Property.city).like(search_term)
            )
        )
    
    total = query.count()
    
    sort_column = {
        'rent_psf': Deal.rent_psf,
        'size_sqft': Deal.size_sqft,
        'created_at': Deal.created_at,
        'lease_start_date': Deal.lease_start_date,
    }.get(params.sort_by, Deal.created_at)
    
    if params.sort_order == 'asc':
        query = query.order_by(sort_column.asc())
    else:
        query = query.order_by(sort_column.desc())
    
    offset = (params.page - 1) * params.page_size
    deals = query.offset(offset).limit(params.page_size).all()
    
    return deals, total


def get_market_summary(
    db: Session, 
    params: MarketSummaryParams
) -> dict:
    query = db.query(Deal).join(Property)
    
    if params.city:
        query = query.filter(func.lower(Property.city) == params.city.lower())
    
    if params.state:
        query = query.filter(func.lower(Property.state) == params.state.lower())
    
    if params.min_sqft:
        query = query.filter(Deal.size_sqft >= params.min_sqft)
    
    if params.max_sqft:
        query = query.filter(Deal.size_sqft <= params.max_sqft)
    
    deals = query.all()
    
    if not deals:
        return {
            'deal_count': 0,
            'average_rent_psf': None,
            'median_rent_psf': None,
            'min_rent_psf': None,
            'max_rent_psf': None,
            'average_size_sqft': None,
            'lease_type_breakdown': []
        }
    
    rents = [float(d.rent_psf) for d in deals]
    sizes = [d.size_sqft for d in deals]
    
    rents_sorted = sorted(rents)
    n = len(rents_sorted)
    median = rents_sorted[n // 2] if n % 2 == 1 else (rents_sorted[n // 2 - 1] + rents_sorted[n // 2]) / 2
    
    lease_counts = {}
    for deal in deals:
        lt = deal.lease_type.value
        lease_counts[lt] = lease_counts.get(lt, 0) + 1
    
    breakdown = [
        LeaseTypeBreakdown(
            lease_type=lt,
            count=count,
            percentage=round(count / len(deals) * 100, 1)
        )
        for lt, count in sorted(lease_counts.items())
    ]
    
    return {
        'deal_count': len(deals),
        'average_rent_psf': round(sum(rents) / len(rents), 2),
        'median_rent_psf': round(median, 2),
        'min_rent_psf': round(min(rents), 2),
        'max_rent_psf': round(max(rents), 2),
        'average_size_sqft': round(sum(sizes) / len(sizes), 0),
        'lease_type_breakdown': breakdown
    }


def get_city_state_options(db: Session) -> List[dict]:
    results = db.query(
        Property.city,
        Property.state,
        func.count(Deal.id).label('deal_count')
    ).join(Deal).group_by(
        Property.city,
        Property.state
    ).order_by(
        Property.state,
        Property.city
    ).all()
    
    return [
        {'city': r.city, 'state': r.state, 'deal_count': r.deal_count}
        for r in results
    ]