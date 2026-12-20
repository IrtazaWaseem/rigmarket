export const HARDWARE_CATEGORIES = [
  'CPU',
  'GPU',
  'Motherboard',
  'RAM',
  'PSU',
  'Storage'
];

export const LISTING_CONDITIONS = ['Like New', 'Used - Good', 'Used - Fair'];

export const SYSTEM_MEMORY_TYPES = ['DDR4', 'DDR5'];

export const GPU_MEMORY_TYPES = ['GDDR6', 'GDDR6X', 'N/A'];

export const ALL_MEMORY_TYPES = ['DDR4', 'DDR5', 'GDDR6', 'GDDR6X', 'N/A'];

export const LISTING_STATUSES = ['available', 'reserved', 'sold', 'removed'];

export const POPULAR_CITIES = [
  'Islamabad',
  'Rawalpindi',
  'Lahore',
  'Karachi',
  'Peshawar',
  'Faisalabad',
  'Multan'
];

export const COMMON_SOCKETS = [
  'AM4',
  'AM5',
  'LGA1200',
  'LGA1700',
  'LGA1851'
];

export const formatPKR = (amount) => {
  const value = Number(amount);
  if (!Number.isFinite(value)) {
    return 'PKR 0';
  }
  return `PKR ${value.toLocaleString('en-PK')}`;
};

export const getEntityId = (entity) => {
  if (!entity) return '';
  if (typeof entity === 'string') return entity;
  return String(entity._id || entity.id || '');
};

export const canManageListing = (listing, user) => {
  if (!listing || !user) return false;
  if (user.role === 'admin') return true;
  return getEntityId(listing.sellerId) === getEntityId(user);
};
