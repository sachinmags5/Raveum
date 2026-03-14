const express = require('express');
const Property = require('../models/Property');
const { auth, adminOnly } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/properties
 * List all active properties
 */
router.get('/', async (req, res, next) => {
  try {
    const { status, city, minPrice, maxPrice, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (city) filter['location.city'] = new RegExp(city, 'i');
    if (minPrice || maxPrice) {
      filter.pricePerShare = {};
      if (minPrice) filter.pricePerShare.$gte = Number(minPrice);
      if (maxPrice) filter.pricePerShare.$lte = Number(maxPrice);
    }

    const properties = await Property.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Property.countDocuments(filter);

    res.json({
      properties,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/properties/:id
 * Get a single property by ID
 */
router.get('/:id', async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ error: 'Property not found' });
    }
    res.json({ property });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/properties
 * Create a new property (admin only)
 */
router.post('/', auth, adminOnly, async (req, res, next) => {
  try {
    const { name, location, description, totalShares, pricePerShare, expectedReturn, fundingDeadline } = req.body;

    const property = await Property.create({
      name,
      location,
      description,
      totalShares,
      availableShares: totalShares,
      pricePerShare,
      status: 'active',
      expectedReturn,
      fundingDeadline
    });

    res.status(201).json({ property });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/properties/:id
 * Update a property (admin only)
 */
router.put('/:id', auth, adminOnly, async (req, res, next) => {
  try {
    const allowedUpdates = ['name', 'location', 'description', 'status', 'expectedReturn', 'fundingDeadline'];
    const updates = {};

    for (const key of allowedUpdates) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    const property = await Property.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    if (!property) {
      return res.status(404).json({ error: 'Property not found' });
    }

    res.json({ property });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/properties/bulk-import
 * Import multiple properties at once (admin only)
 * Accepts a JSON payload with an array of property objects
 */
router.post('/bulk-import', auth, adminOnly, async (req, res, next) => {
  try {
    // Parse the property data from the request
    const rawData = req.body.data;
    const properties = JSON.parse(rawData);

    if (!Array.isArray(properties)) {
      return res.status(400).json({ error: 'Data must be an array of properties' });
    }

    const results = [];
    for (const propData of properties) {
      const property = await Property.create({
        ...propData,
        availableShares: propData.totalShares,
        status: 'active'
      });
      results.push(property);
    }

    res.status(201).json({
      message: `Successfully imported ${results.length} properties`,
      properties: results
    });
  } catch (err) {
    if (err instanceof SyntaxError) {
      return res.status(400).json({ error: 'Invalid JSON data' });
    }
    next(err);
  }
});

/**
 * DELETE /api/properties/:id
 * Delete a property (admin only, only if no active investments)
 */
router.delete('/:id', auth, adminOnly, async (req, res, next) => {
  try {
    const Investment = require('../models/Investment');

    const activeInvestments = await Investment.countDocuments({
      propertyId: req.params.id,
      status: 'active'
    });

    if (activeInvestments > 0) {
      return res.status(400).json({
        error: 'Cannot delete property with active investments'
      });
    }

    const property = await Property.findByIdAndDelete(req.params.id);
    if (!property) {
      return res.status(404).json({ error: 'Property not found' });
    }

    res.json({ message: 'Property deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
