import java.sql.*;
import java.util.*;

public class OrderAndReviewDAO {

    public long saveOrder(String orderCode, String custName, String custEmail, String custPhone, String address, double totalAmount, List<String[]> items) throws SQLException {
        String orderSql = "INSERT INTO orders (order_code, customer_name, customer_email, customer_phone, shipping_address, total_amount) VALUES (?, ?, ?, ?, ?, ?)";
        String itemSql = "INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price) VALUES (?, ?, ?, ?, ?)";

        try (Connection conn = DBConnection.getConnection()) {
            conn.setAutoCommit(false);
            try {
                long orderId = -1;
                try (PreparedStatement ps = conn.prepareStatement(orderSql, Statement.RETURN_GENERATED_KEYS)) {
                    ps.setString(1, orderCode);
                    ps.setString(2, custName);
                    ps.setString(3, custEmail);
                    ps.setString(4, custPhone);
                    ps.setString(5, address);
                    ps.setDouble(6, totalAmount);
                    ps.executeUpdate();
                    try (ResultSet keys = ps.getGeneratedKeys()) {
                        if (keys.next()) orderId = keys.getLong(1);
                    }
                }

                if (orderId != -1 && items != null && !items.isEmpty()) {
                    try (PreparedStatement psItem = conn.prepareStatement(itemSql)) {
                        for (String[] item : items) {
                            long validProdId = resolveProductId(conn, Long.parseLong(item[0]), item[1]);
                            if (validProdId != -1) {
                                psItem.setLong(1, orderId);
                                psItem.setLong(2, validProdId);
                                psItem.setString(3, item[1]);
                                psItem.setInt(4, Integer.parseInt(item[2]));
                                psItem.setDouble(5, Double.parseDouble(item[3]));
                                psItem.addBatch();
                            }
                        }
                        psItem.executeBatch();
                    }
                }

                conn.commit();
                return orderId;
            } catch (SQLException e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }

    private long resolveProductId(Connection conn, long rawId, String name) throws SQLException {
        long id = querySingleId(conn, "SELECT id FROM products WHERE id = ?", ps -> ps.setLong(1, rawId));
        if (id != -1) return id;
        id = querySingleId(conn, "SELECT id FROM products WHERE name = ? LIMIT 1", ps -> ps.setString(1, name));
        return id != -1 ? id : querySingleId(conn, "SELECT id FROM products LIMIT 1", ps -> {});
    }

    @FunctionalInterface
    private interface ParamSetter { void set(PreparedStatement ps) throws SQLException; }

    private long querySingleId(Connection conn, String sql, ParamSetter setter) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            setter.set(ps);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getLong(1) : -1;
            }
        }
    }

    public void addReview(long productId, String userName, int rating, String headline, String comment) throws SQLException {
        String sql = "INSERT INTO product_reviews (product_id, user_name, rating, headline, comment) VALUES (?, ?, ?, ?, ?)";
        try (Connection conn = DBConnection.getConnection(); PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, productId);
            ps.setString(2, userName);
            ps.setInt(3, rating);
            ps.setString(4, headline);
            ps.setString(5, comment);
            ps.executeUpdate();
        }
    }

    public String getAllReviewsJson() throws SQLException {
        List<String> rows = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT * FROM product_reviews ORDER BY id DESC");
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Timestamp ts = rs.getTimestamp("created_at");
                String date = ts != null ? ts.toString().substring(0, 10) : "2026-01-01";
                rows.add(String.format(
                    "{\"id\":\"rev_%d\",\"productId\":%d,\"userName\":\"%s\",\"rating\":%d,\"headline\":\"%s\",\"comment\":\"%s\",\"verified\":true,\"helpful\":%d,\"date\":\"%s\"}",
                    rs.getLong("id"), rs.getLong("product_id"), esc(rs.getString("user_name")),
                    rs.getInt("rating"), esc(rs.getString("headline")), esc(rs.getString("comment")),
                    rs.getInt("helpful_count"), date
                ));
            }
        }
        return "[" + String.join(",", rows) + "]";
    }

    public void saveEnquiry(String name, String email, String requirement) throws SQLException {
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement("INSERT INTO contact_enquiries (name, email, requirement) VALUES (?, ?, ?)")) {
            ps.setString(1, name);
            ps.setString(2, email);
            ps.setString(3, requirement);
            ps.executeUpdate();
        }
    }

    private String esc(String val) {
        return val == null ? "" : val.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n").replace("\r", "");
    }
}