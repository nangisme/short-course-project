import mongoose from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";

const RestaurantSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Name is required"],
        trim: true,
        minlength: 2,
    },
    category: {
        type: String,
        required: [true, "Category is required"],
        enum: ["khmer", "chinese", "fast-food", "drinks", "other"],
    },
    address: {
        type: String,
        required: [true, "Address is required"],
    },
    phone: {
        type: String,
    },
    rating: {
        type: Number,
        min: 0,
        max: 5,
        default: 0,
    },
    isOpen: {
        type: Boolean,
        default: true,
    },
}, { timestamps: true })

RestaurantSchema.plugin(mongoosePaginate);

export default mongoose.model("Restaurant", RestaurantSchema);
