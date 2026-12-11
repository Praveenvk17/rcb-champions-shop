import java.sql.*;
import java.util.*;

public class ProductDAO {

    public String getAllProductsJson() throws SQLException {
        List<String> rows = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT * FROM products ORDER BY id ASC");
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                double price = rs.getDouble("price");
                double mrp = rs.getDouble("mrp");
                if (rs.wasNull() || mrp <= 0) mrp = price;
                rows.add(String.format(Locale.US,
                    "{\"id\":%d,\"name\":\"%s\",\"brand\":\"%s\",\"category\":\"%s\",\"spec\":\"%s\",\"mrp\":%.2f,\"price\":%.2f,\"rating\":%.1f,\"img\":\"%s\",\"fallbackType\":\"%s\",\"fallbackColor\":\"%s\"}",
                    rs.getLong("id"), esc(rs.getString("name")), esc(rs.getString("brand")),
                    esc(rs.getString("category")), esc(rs.getString("spec")), mrp, price,
                    rs.getDouble("rating"), esc(rs.getString("img")),
                    esc(rs.getString("fallback_type")), esc(rs.getString("fallback_color"))
                ));
            }
        }
        return "[" + String.join(",", rows) + "]";
    }

    public long addProduct(String name, String brand, String category, String spec, double mrp, double price, double rating, String img, String fallbackType, String fallbackColor) throws SQLException {
        String sql = "INSERT INTO products (name, brand, category, spec, mrp, price, rating, img, fallback_type, fallback_color) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            bindCommon(ps, name, brand, category, spec, mrp, price, rating, img);
            ps.setString(9, fallbackType != null && !fallbackType.isEmpty() ? fallbackType : "bat");
            ps.setString(10, fallbackColor != null && !fallbackColor.isEmpty() ? fallbackColor : "#d32f2f");
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                return keys.next() ? keys.getLong(1) : -1;
            }
        }
    }

    public void updateProduct(long id, String name, String brand, String category, String spec, double mrp, double price, double rating, String img) throws SQLException {
        String sql = "UPDATE products SET name=?, brand=?, category=?, spec=?, mrp=?, price=?, rating=?, img=? WHERE id=?";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            bindCommon(ps, name, brand, category, spec, mrp, price, rating, img);
            ps.setLong(9, id);
            ps.executeUpdate();
        }
    }

    public void deleteProduct(long id) throws SQLException {
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement("DELETE FROM products WHERE id=?")) {
            ps.setLong(1, id);
            ps.executeUpdate();
        }
    }

    private void bindCommon(PreparedStatement ps, String name, String brand, String category, String spec, double mrp, double price, double rating, String img) throws SQLException {
        ps.setString(1, name);
        ps.setString(2, brand);
        ps.setString(3, category);
        ps.setString(4, spec);
        ps.setDouble(5, mrp > 0 ? mrp : price);
        ps.setDouble(6, price);
        ps.setDouble(7, rating);
        ps.setString(8, img);
    }

    private String esc(String val) {
        return val == null ? "" : val.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n").replace("\r", "");
    }
}