import mongoose from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";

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

DriverSchema.plugin(mongoosePaginate);

export default mongoose.model("Driver", DriverSchema);
