// TODO: write the schema and model for Review.
import mongoose from "mongoose";
import Restaurant from "./Restaurant";

const ReviewShema = new mongoose.Schema({
    Restaurant: {
        type: Object,
        ref: Restaurant,
    },
    constomerName: {
        type: String,
    },
    Rating: {
        type: Number,
        min: 1,
        max: 5,
    },
    comment: {
        type: String,
        maxlength: 500,
    }
})

module.exports = mongoose.model('Review', ReviewShema);
// See Part 2 (Data models) on the assignment page.
