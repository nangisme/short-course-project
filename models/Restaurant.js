const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
  },
  category: {
    type: String,
    required: true,
    enum: ["Khmer", "Chinese", "Fast-food", "Drink", "other"],
  },
  address: {
    type: String,
    required: true,
  },
  phone: {
    String,
  },
  // set by the server, not the client
  rating: {
    type: Number,
    min: 0,
    max: 5,
  },
  isOpen: {
    type: Boolean,
    default: true,
  },
});

module.exports = mongoose.model('Restaurant', restaurantSchema);
