import Listing from '../models/Listing.js';
import Offer, { OFFER_STATUSES } from '../models/Offer.js';
import { AppError } from '../utils/AppError.js';

const OBJECT_ID_HEX_REGEX = /^[a-fA-F0-9]{24}$/;
const MIN_OFFER_PRICE = 100;
const MAX_MESSAGE_LENGTH = 300;

const assertValidObjectId = (value, fieldName = 'ID') => {
  if (typeof value !== 'string' || !OBJECT_ID_HEX_REGEX.test(value.trim())) {
    throw new AppError(`Invalid ${fieldName}`, 400);
  }
  return value.trim();
};

const formatOfferContacts = (offerDoc) => {
  const offer = offerDoc.toObject ? offerDoc.toObject() : { ...offerDoc };
  const revealPhones = offer.status === 'accepted';

  if (offer.buyerId && typeof offer.buyerId === 'object') {
    delete offer.buyerId.passwordHash;
    if (!revealPhones) {
      delete offer.buyerId.phone;
    }
  }

  if (offer.sellerId && typeof offer.sellerId === 'object') {
    delete offer.sellerId.passwordHash;
    if (!revealPhones) {
      delete offer.sellerId.phone;
    }
  }

  return offer;
};

const populateOfferQuery = (query) =>
  query
    .populate('listingId', 'title category brand condition price status')
    .populate('buyerId', 'fullName city phone')
    .populate('sellerId', 'fullName city phone');

export const submitOffer = async ({ buyerId, listingId, offeredPrice, message = '' }) => {
  const normalizedListingId = assertValidObjectId(listingId, 'listingId');

  if (typeof offeredPrice !== 'number' || !Number.isFinite(offeredPrice)) {
    throw new AppError('offeredPrice must be a valid number', 400);
  }

  if (offeredPrice < MIN_OFFER_PRICE) {
    throw new AppError(`Offered price must be at least ${MIN_OFFER_PRICE} PKR`, 400);
  }

  if (message !== undefined && typeof message !== 'string') {
    throw new AppError('message must be a string', 400);
  }

  const trimmedMessage = typeof message === 'string' ? message.trim() : '';
  if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
    throw new AppError(
      `message cannot exceed ${MAX_MESSAGE_LENGTH} characters`,
      400
    );
  }

  const listing = await Listing.findById(normalizedListingId);
  if (!listing) {
    throw new AppError('Listing not found', 404);
  }

  if (listing.sellerId.equals(buyerId)) {
    throw new AppError('Forbidden: you cannot submit an offer on your own listing', 403);
  }

  if (listing.status !== 'available') {
    throw new AppError(
      `Cannot submit offer: listing is currently ${listing.status}`,
      409
    );
  }

  if (offeredPrice > listing.price) {
    throw new AppError(
      `Offered price (${offeredPrice} PKR) cannot exceed asking price (${listing.price} PKR)`,
      400
    );
  }

  const existingPending = await Offer.exists({
    listingId: listing._id,
    buyerId,
    status: 'pending'
  });

  if (existingPending) {
    throw new AppError(
      'You already have an active pending offer on this listing',
      409
    );
  }

  let created;
  try {
    created = await Offer.create({
      listingId: listing._id,
      buyerId,
      sellerId: listing.sellerId,
      offeredPrice,
      message: trimmedMessage,
      status: 'pending'
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(
        'You already have an active pending offer on this listing',
        409
      );
    }
    throw err;
  }

  const populated = await populateOfferQuery(Offer.findById(created._id));
  return formatOfferContacts(populated);
};

export const getSentOffers = async (buyerId, query = {}) => {
  const filter = { buyerId };

  if (query.status !== undefined && String(query.status).trim() !== '') {
    const status = String(query.status).trim().toLowerCase();
    if (!OFFER_STATUSES.includes(status)) {
      throw new AppError('Invalid offer status filter', 400, [
        `status must be one of: ${OFFER_STATUSES.join(', ')}`
      ]);
    }
    filter.status = status;
  }

  const offers = await populateOfferQuery(
    Offer.find(filter).sort({ createdAt: -1 })
  );

  return offers.map(formatOfferContacts);
};

export const getReceivedOffers = async (sellerId, query = {}) => {
  const filter = { sellerId };

  if (query.listingId !== undefined && String(query.listingId).trim() !== '') {
    filter.listingId = assertValidObjectId(String(query.listingId), 'listingId');
  }

  if (query.status !== undefined && String(query.status).trim() !== '') {
    const status = String(query.status).trim().toLowerCase();
    if (!OFFER_STATUSES.includes(status)) {
      throw new AppError('Invalid offer status filter', 400, [
        `status must be one of: ${OFFER_STATUSES.join(', ')}`
      ]);
    }
    filter.status = status;
  }

  const offers = await populateOfferQuery(
    Offer.find(filter).sort({ createdAt: -1 })
  );

  return offers.map(formatOfferContacts);
};

export const respondToOffer = async ({ offerId, sellerId, action }) => {
  const normalizedOfferId = assertValidObjectId(offerId, 'offerId');

  if (action !== 'accept' && action !== 'reject') {
    throw new AppError("action must be 'accept' or 'reject'", 400);
  }

  const offer = await Offer.findById(normalizedOfferId);
  if (!offer) {
    throw new AppError('Offer not found', 404);
  }

  if (!offer.sellerId.equals(sellerId)) {
    throw new AppError(
      'Forbidden: only the listing seller can respond to this offer',
      403
    );
  }

  if (offer.status !== 'pending') {
    throw new AppError(
      `Cannot respond to offer: current status is '${offer.status}'`,
      409
    );
  }

  const respondedAt = new Date();

  if (action === 'reject') {
    const rejectedOffer = await Offer.findOneAndUpdate(
      { _id: offer._id, sellerId, status: 'pending' },
      { $set: { status: 'rejected', respondedAt } },
      { new: true }
    );

    if (!rejectedOffer) {
      throw new AppError('Offer is no longer pending', 409);
    }

    const [populatedOffer, currentListing] = await Promise.all([
      populateOfferQuery(Offer.findById(rejectedOffer._id)),
      Listing.findById(offer.listingId).populate('sellerId', 'fullName city')
    ]);

    return {
      offer: formatOfferContacts(populatedOffer),
      updatedListing: currentListing
    };
  }

  /*
   * ACCEPT WORKFLOW — Concurrency & Standalone MongoDB Limitations:
   * Standalone MongoDB does not support multi-document ACID transactions.
   * Step 1 uses a single-document atomic conditional update (status: 'available' -> 'reserved')
   * to prevent concurrent double-acceptance on the same listing.
   * Steps 2 & 3 include explicit compensating rollbacks if a later step fails.
   */
  const reservedListing = await Listing.findOneAndUpdate(
    { _id: offer.listingId, sellerId, status: 'available' },
    { $set: { status: 'reserved' } },
    { new: true }
  ).populate('sellerId', 'fullName city');

  if (!reservedListing) {
    throw new AppError(
      'Listing is no longer available to reserve',
      409
    );
  }

  let acceptedOffer;
  try {
    acceptedOffer = await Offer.findOneAndUpdate(
      { _id: offer._id, sellerId, status: 'pending' },
      { $set: { status: 'accepted', respondedAt } },
      { new: true }
    );
  } catch (err) {
    // Compensate: release listing reservation
    await Listing.findOneAndUpdate(
      { _id: offer.listingId, status: 'reserved' },
      { $set: { status: 'available' } }
    ).catch((rollbackErr) => {
      console.error('[Offer Compensation Failed - Listing Rollback]', rollbackErr);
    });
    throw err;
  }

  if (!acceptedOffer) {
    // Offer transitioned concurrently (e.g., buyer withdrew) — release listing reservation
    await Listing.findOneAndUpdate(
      { _id: offer.listingId, status: 'reserved' },
      { $set: { status: 'available' } }
    ).catch((rollbackErr) => {
      console.error('[Offer Compensation Failed - Listing Rollback]', rollbackErr);
    });
    throw new AppError('Offer is no longer pending', 409);
  }

  try {
    await Offer.updateMany(
      {
        listingId: offer.listingId,
        _id: { $ne: offer._id },
        status: 'pending'
      },
      { $set: { status: 'rejected', respondedAt } }
    );
  } catch (err) {
    // Compensate both accepted offer and reserved listing on partial failure
    await Promise.all([
      Offer.findOneAndUpdate(
        { _id: offer._id, status: 'accepted' },
        { $set: { status: 'pending', respondedAt: null } }
      ),
      Listing.findOneAndUpdate(
        { _id: offer.listingId, status: 'reserved' },
        { $set: { status: 'available' } }
      )
    ]).catch((rollbackErr) => {
      console.error('[Offer Compensation Failed - Multi-step Rollback]', rollbackErr);
    });
    throw new AppError(
      'Failed to finalize competing offers; reservation rolled back',
      500
    );
  }

  const populatedOffer = await populateOfferQuery(
    Offer.findById(acceptedOffer._id)
  );

  return {
    offer: formatOfferContacts(populatedOffer),
    updatedListing: reservedListing
  };
};

export const withdrawOffer = async ({ offerId, buyerId }) => {
  const normalizedOfferId = assertValidObjectId(offerId, 'offerId');

  const offer = await Offer.findById(normalizedOfferId);
  if (!offer) {
    throw new AppError('Offer not found', 404);
  }

  if (!offer.buyerId.equals(buyerId)) {
    throw new AppError(
      'Forbidden: only the buyer who submitted this offer can withdraw it',
      403
    );
  }

  if (offer.status !== 'pending') {
    throw new AppError(
      `Cannot withdraw offer: offer has already been '${offer.status}'`,
      409
    );
  }

  const withdrawn = await Offer.findOneAndUpdate(
    { _id: offer._id, buyerId, status: 'pending' },
    { $set: { status: 'withdrawn' } },
    { new: true }
  );

  if (!withdrawn) {
    throw new AppError('Offer is no longer pending', 409);
  }

  const populated = await populateOfferQuery(Offer.findById(withdrawn._id));
  return formatOfferContacts(populated);
};
