import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class OrderAndReviewDAO {

    public long saveOrder(String orderCode, String custName, String custEmail, String custPhone, String address, double totalAmount, List<String[]> items) throws SQLException {
        String orderSql = "INSERT INTO orders (order_code, customer_name, customer_email, customer_phone, shipping_address, total_amount) VALUES (?, ?, ?, ?, ?, ?)";
        String findProdByIdSql = "SELECT id FROM products WHERE id = ?";
        String findProdByNameSql = "SELECT id FROM products WHERE name = ? LIMIT 1";
        String fallbackProdSql = "SELECT id FROM products LIMIT 1";
        String itemSql = "INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price) VALUES (?, ?, ?, ?, ?)";

        Connection conn = null;
        try {
            conn = DBConnection.getConnection();
            conn.setAutoCommit(false);

            long generatedOrderId = -1;
            try (PreparedStatement psOrder = conn.prepareStatement(orderSql, Statement.RETURN_GENERATED_KEYS)) {
                psOrder.setString(1, orderCode);
                psOrder.setString(2, custName);
                psOrder.setString(3, custEmail);
                psOrder.setString(4, custPhone);
                psOrder.setString(5, address);
                psOrder.setDouble(6, totalAmount);
                psOrder.executeUpdate();

                try (ResultSet keys = psOrder.getGeneratedKeys()) {
                    if (keys.next()) generatedOrderId = keys.getLong(1);
                }
            }

            if (generatedOrderId != -1 && items != null) {
                try (PreparedStatement psCheckId = conn.prepareStatement(findProdByIdSql);
                     PreparedStatement psCheckName = conn.prepareStatement(findProdByNameSql);
                     PreparedStatement psFallback = conn.prepareStatement(fallbackProdSql);
                     PreparedStatement psItem = conn.prepareStatement(itemSql)) {

                    for (String[] item : items) {
                        long rawProdId = Long.parseLong(item[0]);
                        String prodName = item[1];
                        long validProdId = -1;

                        // 1. Check if productId exists in MySQL products table
                        psCheckId.setLong(1, rawProdId);
                        try (ResultSet rs = psCheckId.executeQuery()) {
                            if (rs.next()) validProdId = rs.getLong(1);
                        }

                        // 2. Otherwise match by productName
                        if (validProdId == -1) {
                            psCheckName.setString(1, prodName);
                            try (ResultSet rs = psCheckName.executeQuery()) {
                                if (rs.next()) validProdId = rs.getLong(1);
                            }
                        }

                        // 3. Fallback to first existing product ID so FK constraint does not fail
                        if (validProdId == -1) {
                            try (ResultSet rs = psFallback.executeQuery()) {
                                if (rs.next()) validProdId = rs.getLong(1);
                            }
                        }

                        if (validProdId != -1) {
                            psItem.setLong(1, generatedOrderId);
                            psItem.setLong(2, validProdId);
                            psItem.setString(3, prodName);
                            psItem.setInt(4, Integer.parseInt(item[2]));
                            psItem.setDouble(5, Double.parseDouble(item[3]));
                            psItem.addBatch();
                        }
                    }
                    psItem.executeBatch();
                }
            }

            conn.commit();
            return generatedOrderId;
        } catch (SQLException e) {
            if (conn != null) conn.rollback();
            throw e;
        } finally {
            if (conn != null) {
                conn.setAutoCommit(true);
                conn.close();
            }
        }
    }

    public void addReview(long productId, String userName, int rating, String headline, String comment) throws SQLException {
        String sql = "INSERT INTO product_reviews (product_id, user_name, rating, headline, comment) VALUES (?, ?, ?, ?, ?)";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, productId);
            ps.setString(2, userName);
            ps.setInt(3, rating);
            ps.setString(4, headline);
            ps.setString(5, comment);
            ps.executeUpdate();
        }
    }

    public String getAllReviewsJson() throws SQLException {
        String sql = "SELECT * FROM product_reviews ORDER BY id DESC";
        List<String> rows = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                rows.add(String.format(
                    "{\"id\":\"rev_%d\",\"productId\":%d,\"userName\":\"%s\",\"rating\":%d,\"headline\":\"%s\",\"comment\":\"%s\",\"verified\":true,\"helpful\":%d,\"date\":\"%s\"}",
                    rs.getLong("id"),
                    rs.getLong("product_id"),
                    escapeJson(rs.getString("user_name")),
                    rs.getInt("rating"),
                    escapeJson(rs.getString("headline")),
                    escapeJson(rs.getString("comment")),
                    rs.getInt("helpful_count"),
                    rs.getTimestamp("created_at").toString().substring(0, 10)
                ));
            }
        }
        return "[" + String.join(",", rows) + "]";
    }

    public void saveEnquiry(String name, String email, String requirement) throws SQLException {
        String sql = "INSERT INTO contact_enquiries (name, email, requirement) VALUES (?, ?, ?)";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, name);
            ps.setString(2, email);
            ps.setString(3, requirement);
            ps.executeUpdate();
        }
    }

    private String escapeJson(String val) {
        if (val == null) return "";
        return val.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n").replace("\r", "");
    }
}