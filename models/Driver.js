import mongoose from "mongoose";

const DriverSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Name is required"],
        trim: true,
    },
    phone: {
        type: String,
        required: [true, "Phone is required"],
        unique: true,
    },
    vehicle: {
        type: String,
        required: [true, "Vehicle is required"],
        enum: ["motorbike", "tuktuk", "car"],
    },
    isAvailable: {
        type: Boolean,
        default: true,
    },
}, { timestamps: true })

export default mongoose.model("Driver", DriverSchema);
