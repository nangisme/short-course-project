import mongoose from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";

const MenuItemSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Name is required"],
        trim: true,
    },
    description: {
        type: String,
    },
    price: {
        type: Number,
        required: [true, "Price is required"],
        min: [0.5, "Price must be at least 0.5"],
    },
    restaurant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Restaurant",
        required: [true, "Restaurant is required"],
    },
    isAvailable: {
        type: Boolean,
        default: true,
    },
}, { timestamps: true })

MenuItemSchema.plugin(mongoosePaginate);

export default mongoose.model("MenuItem", MenuItemSchema);
