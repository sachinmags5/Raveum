const express = require("express");
const Investment = require("../models/Investment");
const Property = require("../models/Property");
const { auth } = require("../middleware/auth");
const { calculateInvestmentAmount } = require("../utils/calculations");

const router = express.Router();

/**
 * POST /api/investments/invest
 * Purchase shares in a property
 */
// router.post('/invest', auth, async (req, res, next) => {
//   try {
//     const { propertyId, shares } = req.body;

//     if (!propertyId || !shares || shares < 1) {
//       return res.status(400).json({ error: 'Valid propertyId and shares (>= 1) are required' });
//     }

//     // Fetch the property
//     const property = await Property.findById(propertyId);
//     if (!property) {
//       return res.status(404).json({ error: 'Property not found' });
//     }

//     if (property.status !== 'active') {
//       return res.status(400).json({ error: 'Property is not available for investment' });
//     }

//     // Check share availability
//     if (shares > property.availableShares) {
//       return res.status(400).json({
//         error: `Not enough shares available. Available: ${property.availableShares}`
//       });
//     }

//     const investedAmount = calculateInvestmentAmount(shares, property.pricePerShare);

//     // Create the investment record
//     const investment = Investment.create({
//       userId: req.userId,
//       propertyId: property._id,
//       shares,
//       investedAmount,
//       status: 'active'
//     });

//     // Update available shares
//     property.availableShares -= shares;
//     await property.save();

//     // Check if property is fully funded
//     if (property.availableShares === 0) {
//       property.status = 'funded';
//       await property.save();
//     }

//     res.status(201).json({
//       message: 'Investment successful',
//       investment,
//       remainingShares: property.availableShares
//     });
//   } catch (err) {
//     next(err);
//   }
// });
router.post("/invest", auth, async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { propertyId, shares } = req.body;

    if (!propertyId || !shares || shares < 1) {
      await session.abortTransaction();
      return res.status(400).json({
        error: "Valid propertyId and shares (>= 1) are required",
      });
    }

    // Atomic check + update
    const property = await Property.findOneAndUpdate(
      {
        _id: propertyId,
        status: "active",
        availableShares: { $gte: shares },
      },
      {
        $inc: { availableShares: -shares },
      },
      {
        new: true,
        session,
      },
    );

    if (!property) {
      await session.abortTransaction();
      return res.status(400).json({
        error: "Property unavailable or insufficient shares",
      });
    }

    const investedAmount = calculateInvestmentAmount(
      shares,
      property.pricePerShare,
    );

    const investment = await Investment.create(
      [
        {
          userId: req.userId,
          propertyId: property._id,
          shares,
          investedAmount,
          status: "active",
        },
      ],
      { session },
    );

    // Mark property funded if shares finished
    if (property.availableShares === 0) {
      await Property.updateOne(
        { _id: propertyId },
        { status: "funded" },
        { session },
      );
    }

    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      message: "Investment successful",
      investment: investment[0],
      remainingShares: property.availableShares,
    });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    next(err);
  }
});

/**
 * GET /api/investments
 * List all investments for the authenticated user
 */
router.get("/", auth, async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;

    const filter = { userId: req.userId };
    if (status) filter.status = status;

    const investments = await Investment.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Investment.countDocuments(filter);

    res.json({
      investments,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/investments/portfolio
 * Get portfolio summary with property details for the authenticated user
 */
// router.get("/portfolio", auth, async (req, res, next) => {
//   try {
//     const investments = await Investment.find({
//       userId: req.userId,
//       status: "active",
//     });

//     // Build portfolio with property details
//     const portfolio = [];
//     for (const investment of investments) {
//       const property = await Property.findById(investment.propertyId);
//       portfolio.push({
//         investmentId: investment._id,
//         property: {
//           id: property._id,
//           name: property.name,
//           location: property.location,
//           pricePerShare: property.pricePerShare,
//           status: property.status,
//         },
//         shares: investment.shares,
//         investedAmount: investment.investedAmount,
//         currentValue: investment.shares * property.pricePerShare,
//         investedAt: investment.createdAt,
//       });
//     }

//     const totalInvested = portfolio.reduce(
//       (sum, p) => sum + p.investedAmount,
//       0,
//     );
//     const totalCurrentValue = portfolio.reduce(
//       (sum, p) => sum + p.currentValue,
//       0,
//     );

//     res.json({
//       portfolio,
//       summary: {
//         totalInvestments: portfolio.length,
//         totalInvested: Math.round(totalInvested * 100) / 100,
//         totalCurrentValue: Math.round(totalCurrentValue * 100) / 100,
//       },
//     });
//   } catch (err) {
//     next(err);
//   }
// });

router.get("/portfolio", auth, async (req, res, next) => {
  try {
    const portfolio = await Investment.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(req.userId),
          status: "active",
        },
      },

      {
        $lookup: {
          from: "properties",
          localField: "propertyId",
          foreignField: "_id",
          as: "property",
        },
      },

      { $unwind: "$property" },

      {
        $addFields: {
          currentValue: {
            $multiply: ["$shares", "$property.pricePerShare"],
          },
        },
      },

      {
        $project: {
          investmentId: "$_id",
          shares: 1,
          investedAmount: 1,
          investedAt: "$createdAt",
          currentValue: 1,
          property: {
            id: "$property._id",
            name: "$property.name",
            location: "$property.location",
            pricePerShare: "$property.pricePerShare",
            status: "$property.status",
          },
        },
      },

      { $sort: { investedAt: -1 } },
    ]);

    const totalInvested = portfolio.reduce(
      (sum, p) => sum + p.investedAmount,
      0,
    );

    const totalCurrentValue = portfolio.reduce(
      (sum, p) => sum + p.currentValue,
      0,
    );

    res.json({
      portfolio,
      summary: {
        totalInvestments: portfolio.length,
        totalInvested: Number(totalInvested.toFixed(2)),
        totalCurrentValue: Number(totalCurrentValue.toFixed(2)),
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/investments/:id/cancel
 * Cancel an investment
 */
router.post("/:id/cancel", auth, async (req, res, next) => {
  try {
    const investment = await Investment.findOne({
      _id: req.params.id,
      userId: req.userId,
    });

    if (!investment) {
      return res.status(404).json({ error: "Investment not found" });
    }

    if (investment.status !== "active") {
      return res
        .status(400)
        .json({ error: "Only active investments can be cancelled" });
    }

    // Update investment status
    investment.status = "cancelled";
    await investment.save();

    // Return shares to property
    const property = await Property.findById(investment.propertyId);
    if (property) {
      property.availableShares += investment.shares;
      if (property.status === "funded") {
        property.status = "active";
      }
      await property.save();
    }

    res.json({
      message: "Investment cancelled successfully",
      investment,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
