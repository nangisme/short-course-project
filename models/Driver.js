// TODO: write the schema and model for Driver.
import mongoose from "mongoose";

const DriverSchema = new mongoose.Schema({
    name: {
        type: String,
        trim: true,
    },
    phone: {
        type: String,
        unique: true,
    },
    vehicle: {
        type: String,
        enum: ["Motorbike", "TukTuk", "Car"]
    },
    isAvailable: {
        type: Boolean,
        default: true,
    }
})

module.exports = mongoose.model('Driver', DriverSchema);
// See Part 2 (Data models) on the assignment page.
