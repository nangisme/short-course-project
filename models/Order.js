import mongoose from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";

// saved inside the order, so no _id
const OrderItemSchema = new mongoose.Schema({
    menuItem: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "MenuItem",
        required: [true, "Menu item is required"],
    },
    name: {
        type: String,
        required: [true, "Name is required"],
    },
    price: {
        type: Number,
        required: [true, "Price is required"],
    },
    quantity: {
        type: Number,
        required: [true, "Quantity is required"],
        min: [1, "Quantity must be a whole number"],
        validate: {
            validator: Number.isInteger,
            message: "Quantity must be a whole number",
        },
    },
}, { _id: false })

const OrderSchema = new mongoose.Schema({
    customerName: {
        type: String,
        required: [true, "Customer name is required"],
    },
    customerPhone: {
        type: String,
        required: [true, "Customer phone is required"],
    },
    restaurant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Restaurant",
        required: [true, "Restaurant is required"],
    },
    driver: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Driver",
    },
    items: {
        type: [OrderItemSchema],
        validate: {
            validator: (items) => items.length >= 1,
            message: "Order needs at least one item",
        },
    },
    // set by the server
    total: {
        type: Number,
    },
    status: {
        type: String,
        enum: ["pending", "preparing", "delivered", "cancelled"],
        default: "pending",
    },
}, { timestamps: true })

OrderSchema.pre("validate", function () {
    this.total = Math.round(this.items.reduce((sum, i) => sum + (i.price || 0) * (i.quantity || 0), 0) * 100) / 100;
})

OrderSchema.plugin(mongoosePaginate);

export default mongoose.model("Order", OrderSchema);
