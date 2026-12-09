import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class ProductDAO {

    public String getAllProductsJson() throws SQLException {
        String sql = "SELECT * FROM products ORDER BY id ASC";
        List<String> rows = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                double price = rs.getDouble("price");
                double mrp = rs.getDouble("mrp");
                if (rs.wasNull() || mrp <= 0) {
                    mrp = price;
                }
                rows.add(String.format(
                    "{\"id\":%d,\"name\":\"%s\",\"brand\":\"%s\",\"category\":\"%s\",\"spec\":\"%s\",\"mrp\":%.2f,\"price\":%.2f,\"rating\":%.1f,\"img\":\"%s\",\"fallbackType\":\"%s\",\"fallbackColor\":\"%s\"}",
                    rs.getLong("id"),
                    escapeJson(rs.getString("name")),
                    escapeJson(rs.getString("brand")),
                    escapeJson(rs.getString("category")),
                    escapeJson(rs.getString("spec")),
                    mrp,
                    price,
                    rs.getDouble("rating"),
                    escapeJson(rs.getString("img")),
                    escapeJson(rs.getString("fallback_type")),
                    escapeJson(rs.getString("fallback_color"))
                ));
            }
        }
        return "[" + String.join(",", rows) + "]";
    }

    public long addProduct(String name, String brand, String category, String spec, double mrp, double price, double rating, String img, String fallbackType, String fallbackColor) throws SQLException {
        String sql = "INSERT INTO products (name, brand, category, spec, mrp, price, rating, img, fallback_type, fallback_color) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, name);
            ps.setString(2, brand);
            ps.setString(3, category);
            ps.setString(4, spec);
            ps.setDouble(5, mrp > 0 ? mrp : price);
            ps.setDouble(6, price);
            ps.setDouble(7, rating);
            ps.setString(8, img);
            ps.setString(9, fallbackType != null && !fallbackType.isEmpty() ? fallbackType : "bat");
            ps.setString(10, fallbackColor != null && !fallbackColor.isEmpty() ? fallbackColor : "#d32f2f");
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) return keys.getLong(1);
            }
        }
        return -1;
    }

    public void updateProduct(long id, String name, String brand, String category, String spec, double mrp, double price, double rating, String img) throws SQLException {
        String sql = "UPDATE products SET name=?, brand=?, category=?, spec=?, mrp=?, price=?, rating=?, img=? WHERE id=?";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, name);
            ps.setString(2, brand);
            ps.setString(3, category);
            ps.setString(4, spec);
            ps.setDouble(5, mrp > 0 ? mrp : price);
            ps.setDouble(6, price);
            ps.setDouble(7, rating);
            ps.setString(8, img);
            ps.setLong(9, id);
            ps.executeUpdate();
        }
    }

    public void deleteProduct(long id) throws SQLException {
        String sql = "DELETE FROM products WHERE id=?";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, id);
            ps.executeUpdate();
        }
    }

    private String escapeJson(String val) {
        if (val == null) return "";
        return val.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n").replace("\r", "");
    }
}