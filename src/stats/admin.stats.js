const mongoose = require("mongoose");
const express = require("express");
const Order = require("../orders/order.model");
const Book = require("../books/book.model");
const router = express.Router();

// admin stats route
router.get("/", async (req, res) => {
  try {
    // 1. Total Orders
    const totalOrders = await Order.countDocuments();

    // 2. Total Sales (Revenue)
    const totalSales = await Order.aggregate([
      {
        $group: {
          _id: null,
          totalSales: { $sum: "$totalPrice" },
        },
      },
    ]);

    // 3. Trending Books (based on the trending flag)
    const trendingBooksCount = await Book.aggregate([
      { $match: { trending: true } },
      { $count: "trendingBooksCount" },
    ]);
    const trendingBooks = trendingBooksCount.length > 0 ? trendingBooksCount[0].trendingBooksCount : 0;

    // 4. Total Books
    const totalBooks = await Book.countDocuments();

    // 5. Monthly Sales Aggregation
    const monthlySales = await Order.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          totalSales: { $sum: "$totalPrice" },
          totalOrders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // 6. Total Customers (Unique emails in orders)
    const totalCustomers = await Order.distinct("email").then((emails) => emails.length);

    // 7. Low Stock Books (quantity < 5)
    const lowStockBooks = await Book.find({ quantity: { $lt: 5 } }).limit(5);

    // 8. Recent Orders
    const recentOrders = await Order.find().sort({ createdAt: -1 }).limit(10);

    // 9. Top Selling Books (Aggregation by productIds)
    const topSellingBooks = await Order.aggregate([
      { $unwind: "$productIds" },
      {
        $group: {
          _id: "$productIds",
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: "books",
          localField: "_id",
          foreignField: "_id",
          as: "bookDetails",
        },
      },
      { $unwind: "$bookDetails" },
    ]);

    res.status(200).json({
      totalOrders,
      totalSales: totalSales[0]?.totalSales || 0,
      trendingBooks,
      totalBooks,
      monthlySales,
      totalCustomers,
      lowStockBooks,
      recentOrders,
      topSellingBooks,
    });
  } catch (error) {
    console.error("Error fetching admin stats:", error);
    res.status(500).json({ message: "Failed to fetch admin stats" });
  }
});

module.exports = router;
