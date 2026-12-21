import { asyncHandler } from '../utils/asyncHandler.js';
import {
  submitOffer,
  getSentOffers,
  getReceivedOffers,
  respondToOffer,
  withdrawOffer
} from '../services/offerService.js';

export const createOffer = asyncHandler(async (req, res) => {
  const { listingId, offeredPrice, message } = req.body || {};
  const offer = await submitOffer({
    buyerId: req.user.id,
    listingId,
    offeredPrice,
    message
  });

  res.status(201).json({ offer });
});

export const listSentOffers = asyncHandler(async (req, res) => {
  const offers = await getSentOffers(req.user.id, req.query);
  res.status(200).json({ offers });
});

export const listReceivedOffers = asyncHandler(async (req, res) => {
  const offers = await getReceivedOffers(req.user.id, req.query);
  res.status(200).json({ offers });
});

export const respondOffer = asyncHandler(async (req, res) => {
  const { action } = req.body || {};
  const result = await respondToOffer({
    offerId: req.params.id,
    sellerId: req.user.id,
    action
  });

  res.status(200).json(result);
});

export const withdrawMyOffer = asyncHandler(async (req, res) => {
  const offer = await withdrawOffer({
    offerId: req.params.id,
    buyerId: req.user.id
  });

  res.status(200).json({ offer });
});
