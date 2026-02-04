from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Numeric, Date, DateTime, 
    ForeignKey, Index, Enum as SQLEnum
)
from sqlalchemy.orm import relationship
import enum

from .database import Base


class LeaseType(enum.Enum):
    NNN = "NNN"
    GROSS = "GROSS"
    MODIFIED = "MODIFIED"
    UNKNOWN = "UNKNOWN"


class Tenant(Base):
    __tablename__ = "tenants"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, unique=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    deals = relationship("Deal", back_populates="tenant")


class Property(Base):
    __tablename__ = "properties"
    
    id = Column(Integer, primary_key=True, index=True)
    street_address = Column(String(255), nullable=False)
    city = Column(String(100), nullable=False, index=True)
    state = Column(String(50), nullable=False, index=True)
    zip_code = Column(String(20), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    deals = relationship("Deal", back_populates="property")
    
    __table_args__ = (
        Index('idx_property_address', 'street_address', 'city', 'state'),
    )


class Deal(Base):
    __tablename__ = "deals"
    
    id = Column(Integer, primary_key=True, index=True)
    
    tenant_id = Column(Integer, ForeignKey("tenants.id"), nullable=False, index=True)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=False, index=True)
    
    size_sqft = Column(Integer, nullable=False)
    rent_psf = Column(Numeric(10, 2), nullable=False)
    lease_type = Column(SQLEnum(LeaseType), nullable=False, default=LeaseType.UNKNOWN, index=True)
    lease_start_date = Column(Date, nullable=False, index=True)
    term_months = Column(Integer, nullable=True)
    
    source = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    tenant = relationship("Tenant", back_populates="deals")
    property = relationship("Property", back_populates="deals")
    
    __table_args__ = (
        Index('idx_deal_dedup', 'tenant_id', 'property_id', 'lease_start_date', unique=True),
    )