const User = require('../auth/userModel');

// Reusable helper to update arrays
const updateArray = async (req, res, field, action) => {
  try {
    const userId = req.user.id;
    const item = req.body;

    let updateQuery = {};
    if (action === 'add') {
      updateQuery = { $addToSet: { [field]: item } }; // Prevents strict duplicates, though object comparison in Mongo isn't perfect for deep objects without unique IDs
    } else if (action === 'remove') {
      // Assuming item contains a unique identifier like id or name
      const identifier = item.id ? { id: item.id } : { name: item.name };
      updateQuery = { $pull: { [field]: identifier } };
    }

    const updatedUser = await User.findByIdAndUpdate(userId, updateQuery, { new: true, runValidators: true });

    // Do not return password
    updatedUser.password = undefined;

    res.status(200).json({
      status: 'success',
      data: {
        user: updatedUser
      }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

exports.addSavedAttraction = (req, res) => updateArray(req, res, 'savedAttractions', 'add');
exports.removeSavedAttraction = (req, res) => updateArray(req, res, 'savedAttractions', 'remove');

exports.addFavoritePlace = (req, res) => updateArray(req, res, 'favoritePlaces', 'add');
exports.removeFavoritePlace = (req, res) => updateArray(req, res, 'favoritePlaces', 'remove');

exports.addSavedRoute = (req, res) => updateArray(req, res, 'savedRoutes', 'add');
exports.removeSavedRoute = (req, res) => updateArray(req, res, 'savedRoutes', 'remove');

exports.addSearchHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { query } = req.body;

    // Remove existing instance of this query to avoid duplicates in the history
    await User.findByIdAndUpdate(userId, {
      $pull: { searchHistory: query }
    });

    // Add to start of array, limit to 20 items using MongoDB $push modifiers
    const updatedUser = await User.findByIdAndUpdate(userId, {
      $push: {
        searchHistory: {
          $each: [query],
          $position: 0,
          $slice: 20
        }
      }
    }, { new: true });

    updatedUser.password = undefined;
    res.status(200).json({ status: 'success', data: { user: updatedUser } });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.clearSearchHistory = async (req, res) => {
  try {
    const updatedUser = await User.findByIdAndUpdate(req.user.id, { $set: { searchHistory: [] } }, { new: true });
    updatedUser.password = undefined;
    res.status(200).json({ status: 'success', data: { user: updatedUser } });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.addRecentDestination = async (req, res) => {
  try {
    const userId = req.user.id;
    const destination = req.body; // e.g. { name: 'Shibuya', coordinates: ... }

    const updatedUser = await User.findByIdAndUpdate(userId, {
      $push: {
        recentDestinations: {
          $each: [destination],
          $position: 0,
          $slice: 10
        }
      }
    }, { new: true });

    updatedUser.password = undefined;
    res.status(200).json({ status: 'success', data: { user: updatedUser } });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
