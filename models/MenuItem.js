// TODO: write the schema and model for MenuItem.
import mongoose from "mongoose";
import Restaurant from "./Restaurant";

const MenuItemSchema = new mongoose.Schema({
    name: {
        type: String,
        trim: true,
    },
    description: {
        type: String,
    },
    price: {
        type: Number,
        min: 0.5,
    },
    Restaurant: {
        type: Boolean,
        default: true,
    }
})

module.exports = mongoose.model('MenuItem', MenuItemSchema);
// See Part 2 (Data models) on the assignment page.
