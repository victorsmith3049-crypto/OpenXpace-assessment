import re
from typing import Optional, Tuple
from decimal import Decimal, InvalidOperation

from .models import LeaseType


def normalize_size(raw_size: any) -> Optional[int]:
    if raw_size is None:
        return None
    
    size_str = str(raw_size).strip().lower()
    
    size_str = re.sub(r'\s*(sf|sqft|sq\.?\s*ft\.?)\s*$', '', size_str, flags=re.IGNORECASE)
    
    size_str = size_str.replace(',', '').strip()
    
    try:
        size = int(float(size_str))
        return size if size > 0 else None
    except (ValueError, TypeError):
        return None


def normalize_rent(raw_rent: any, size_sqft: Optional[int] = None) -> Optional[Decimal]:
    if raw_rent is None:
        return None
    
    rent_str = str(raw_rent).strip()
    
    if rent_str.lower() in ['not provided', 'n/a', 'na', '', 'none', 'tbd']:
        return None
    
    rent_str = rent_str.replace('$', '').strip()
    
    monthly_match = re.match(r'^([\d,]+(?:\.\d+)?)\s*/\s*mo(?:nth)?$', rent_str, re.IGNORECASE)
    if monthly_match:
        monthly_rent = Decimal(monthly_match.group(1).replace(',', ''))
        if size_sqft and size_sqft > 0:
            annual_rent = monthly_rent * 12
            return round(annual_rent / Decimal(size_sqft), 2)
        return None
    
    psf_match = re.match(r'^([\d,]+(?:\.\d+)?)\s*(?:/\s*sf)?$', rent_str, re.IGNORECASE)
    if psf_match:
        try:
            return round(Decimal(psf_match.group(1).replace(',', '')), 2)
        except InvalidOperation:
            return None
    
    return None


def normalize_lease_type(raw_type: any) -> LeaseType:
    if not raw_type:
        return LeaseType.UNKNOWN
    
    type_str = str(raw_type).strip().lower()
    
    if type_str in ['nnn', 'triple net', 'triple-net', 'net net net']:
        return LeaseType.NNN
    
    if type_str in ['gross', 'gross lease'] and 'modif' not in type_str:
        return LeaseType.GROSS
    
    if 'modif' in type_str or type_str in ['mod gross', 'modified']:
        return LeaseType.MODIFIED
    
    return LeaseType.UNKNOWN


def parse_address(raw_address: str) -> Optional[Tuple[str, str, str, Optional[str]]]:
    if not raw_address or not raw_address.strip():
        return None
    
    address = raw_address.strip()
    
    state_pattern = r'\b(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC)\b'
    
    zip_match = re.search(r'(\d{5}(?:-\d{4})?)$', address)
    zip_code = zip_match.group(1) if zip_match else None
    if zip_code:
        address = address[:zip_match.start()].strip().rstrip(',')
    
    state_match = re.search(state_pattern, address, re.IGNORECASE)
    if not state_match:
        return None
    
    state = state_match.group(1).upper()
    
    before_state = address[:state_match.start()].strip().rstrip(',').rstrip()
    
    if ',' in before_state:
        parts = before_state.rsplit(',', 1)
        street = parts[0].strip()
        city = parts[1].strip()
    else:
        words = before_state.split()
        if len(words) >= 2:
            street_suffixes = ['st', 'street', 'ave', 'avenue', 'blvd', 'boulevard', 
                              'rd', 'road', 'dr', 'drive', 'ln', 'lane', 'way', 
                              'pkwy', 'parkway', 'ct', 'court', 'pl', 'place', 'cir']
            
            last_suffix_idx = -1
            for i, word in enumerate(words):
                if word.lower().rstrip('.') in street_suffixes:
                    last_suffix_idx = i
            
            if last_suffix_idx >= 0 and last_suffix_idx < len(words) - 1:
                street = ' '.join(words[:last_suffix_idx + 1])
                city = ' '.join(words[last_suffix_idx + 1:])
            else:
                street = ' '.join(words[:-2]) if len(words) > 2 else words[0]
                city = ' '.join(words[-2:]) if len(words) > 2 else words[-1] if len(words) > 1 else ''
        else:
            return None
    
    if not street or not city:
        return None
    
    return (street, city, state, zip_code)


def normalize_date(raw_date: any) -> Optional[str]:
    if not raw_date:
        return None
    
    date_str = str(raw_date).strip()
    
    if re.match(r'^\d{4}-\d{2}-\d{2}$', date_str):
        return date_str
    
    return None


def normalize_term_months(raw_term: any) -> Optional[int]:
    if raw_term is None:
        return None
    
    try:
        term = int(float(str(raw_term)))
        return term if term > 0 else None
    except (ValueError, TypeError):
        return None