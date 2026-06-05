import express from 'express';
import Tree from '../models/Tree.js';

const router = express.Router();

// GET all trees
router.get('/', async (req, res) => {
  try {
    const trees = await Tree.find().select('-__v');
    res.status(200).json({
      success: true,
      count: trees.length,
      data: trees
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching trees',
      error: error.message
    });
  }
});

// GET single tree by ID
router.get('/:id', async (req, res) => {
  try {
    const tree = await Tree.findOne({ id: req.params.id }).select('-__v');
    
    if (!tree) {
      return res.status(404).json({
        success: false,
        message: 'Tree not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: tree
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching tree',
      error: error.message
    });
  }
});

// CREATE new tree
router.post('/', async (req, res) => {
  try {
    const newTree = await Tree.create(req.body);
    
    res.status(201).json({
      success: true,
      data: newTree
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating tree',
      error: error.message
    });
  }
});

// UPDATE tree
router.put('/:id', async (req, res) => {
  try {
    const tree = await Tree.findOneAndUpdate(
      { id: req.params.id },
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!tree) {
      return res.status(404).json({
        success: false,
        message: 'Tree not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: tree
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating tree',
      error: error.message
    });
  }
});

// DELETE tree
router.delete('/:id', async (req, res) => {
  try {
    const tree = await Tree.findOneAndDelete({ id: req.params.id });
    
    if (!tree) {
      return res.status(404).json({
        success: false,
        message: 'Tree not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting tree',
      error: error.message
    });
  }
});

// Add family member to tree
router.post('/:id/members', async (req, res) => {
  try {
    // Get the tree
    const tree = await Tree.findOne({ id: req.params.id });
    
    if (!tree) {
      return res.status(404).json({
        success: false,
        message: 'Tree not found'
      });
    }
    
    // Update the tree data with the new member
    // The frontend will send the updated tree data
    tree.treeData = req.body.treeData;
    tree.memberCount = req.body.memberCount || tree.memberCount + 1;
    
    await tree.save();
    
    res.status(200).json({
      success: true,
      data: tree
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error adding family member',
      error: error.message
    });
  }
});

// Update family member in tree
router.put('/:id/members/:memberName', async (req, res) => {
  try {
    // Get the tree
    const tree = await Tree.findOne({ id: req.params.id });
    
    if (!tree) {
      return res.status(404).json({
        success: false,
        message: 'Tree not found'
      });
    }
    
    // Update the tree data with the updated member
    // The frontend will send the updated tree data
    tree.treeData = req.body.treeData;
    
    await tree.save();
    
    res.status(200).json({
      success: true,
      data: tree
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating family member',
      error: error.message
    });
  }
});

export default router;