const express = require("express");
const mongoose = require("mongoose");
const Property = require("../models/Property");
const Investment = require("../models/Investment");
const { auth, adminOnly } = require("../middleware/auth");

const router = express.Router();

/**
 * POST /api/distributions/calculate
 * Calculate quarterly distribution for investors
 */
router.post("/calculate", auth, adminOnly, async (req, res, next) => {
  try {
    const { propertyId, totalDistributionAmount } = req.body;

    if (
      !propertyId ||
      !totalDistributionAmount ||
      totalDistributionAmount <= 0
    ) {
      return res.status(400).json({
        error: "propertyId and positive totalDistributionAmount are required",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(propertyId)) {
      return res.status(400).json({ error: "Invalid propertyId" });
    }

    // Ensure property exists
    const property = await Property.findById(propertyId);

    if (!property) {
      return res.status(404).json({ error: "Property not found" });
    }

    // Get active investments
    const investments = await Investment.find({
      propertyId,
      status: "active",
    });

    if (investments.length === 0) {
      return res.status(400).json({
        error: "No active investments found for this property",
      });
    }

    // Calculate total shares owned
    const totalOwnedShares = investments.reduce(
      (sum, inv) => sum + inv.shares,
      0,
    );

    if (totalOwnedShares === 0) {
      return res.status(400).json({
        error: "Total invested shares is zero",
      });
    }

    // Build distribution breakdown
    const breakdown = investments.map((inv) => {
      const percentage = inv.shares / totalOwnedShares;
      const payout = percentage * totalDistributionAmount;

      return {
        userId: inv.userId,
        shares: inv.shares,
        percentage: Number((percentage * 100).toFixed(2)),
        payout: Number(payout.toFixed(2)),
      };
    });

    res.json({
      propertyId,
      propertyName: property.name,
      totalDistributionAmount,
      totalInvestors: investments.length,
      totalSharesConsidered: totalOwnedShares,
      breakdown,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
