import mongoose from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";

const ReviewSchema = new mongoose.Schema({
    restaurant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Restaurant",
        required: [true, "Restaurant is required"],
    },
    customerName: {
        type: String,
        required: [true, "Customer name is required"],
    },
    rating: {
        type: Number,
        required: [true, "Rating is required"],
        min: [1, "Rating must be from 1 to 5"],
        max: [5, "Rating must be from 1 to 5"],
    },
    comment: {
        type: String,
        maxlength: 500,
    },
}, { timestamps: true })

ReviewSchema.plugin(mongoosePaginate);

export default mongoose.model("Review", ReviewSchema);
