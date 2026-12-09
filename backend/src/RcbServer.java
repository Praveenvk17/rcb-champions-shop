import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.*;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class RcbServer {

    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress(8080), 0);
        ProductDAO productDAO = new ProductDAO();
        OrderAndReviewDAO orderReviewDAO = new OrderAndReviewDAO();

        server.createContext("/", exchange -> {
            addCorsHeaders(exchange);
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(204, -1);
                return;
            }
            sendJson(exchange, 200, "{\"status\":\"RCB Java JDBC Server Live\",\"endpoints\":[\"/api/products\",\"/api/orders\",\"/api/reviews\",\"/api/enquiries\"]}");
        });

        server.createContext("/api/products", exchange -> {
            addCorsHeaders(exchange);
            String method = exchange.getRequestMethod();
            if ("OPTIONS".equalsIgnoreCase(method)) {
                exchange.sendResponseHeaders(204, -1);
                return;
            }
            try {
                if ("GET".equalsIgnoreCase(method)) {
                    sendJson(exchange, 200, productDAO.getAllProductsJson());
                } else if ("POST".equalsIgnoreCase(method)) {
                    String body = readBody(exchange);
                    String name = extractJsonString(body, "name");
                    String brand = extractJsonString(body, "brand");
                    String category = extractJsonString(body, "category");
                    String spec = extractJsonString(body, "spec");
                    double price = extractJsonNumber(body, "price", 1000.0);
                    double mrp = extractJsonNumber(body, "mrp", price);
                    double rating = extractJsonNumber(body, "rating", 4.8);
                    String img = extractJsonString(body, "img");
                    String fallbackType = extractJsonString(body, "fallbackType");
                    String fallbackColor = extractJsonString(body, "fallbackColor");

                    long newId = productDAO.addProduct(name, brand, category, spec, mrp, price, rating, img, fallbackType, fallbackColor);
                    sendJson(exchange, 201, "{\"id\":" + newId + ",\"message\":\"Product added\"}");
                } else if ("PUT".equalsIgnoreCase(method)) {
                    String body = readBody(exchange);
                    long id = (long) extractJsonNumber(body, "id", -1);
                    String name = extractJsonString(body, "name");
                    String brand = extractJsonString(body, "brand");
                    String category = extractJsonString(body, "category");
                    String spec = extractJsonString(body, "spec");
                    double price = extractJsonNumber(body, "price", 1000.0);
                    double mrp = extractJsonNumber(body, "mrp", price);
                    double rating = extractJsonNumber(body, "rating", 4.8);
                    String img = extractJsonString(body, "img");

                    productDAO.updateProduct(id, name, brand, category, spec, mrp, price, rating, img);
                    sendJson(exchange, 200, "{\"message\":\"Product updated\"}");
                } else if ("DELETE".equalsIgnoreCase(method)) {
                    String query = exchange.getRequestURI().getQuery();
                    if (query == null || !query.contains("=")) {
                        sendJson(exchange, 400, "{\"error\":\"Missing product id\"}");
                        return;
                    }
                    long id = Long.parseLong(query.split("=")[1]);
                    productDAO.deleteProduct(id);
                    sendJson(exchange, 200, "{\"message\":\"Product deleted\"}");
                }
            } catch (Exception e) {
                e.printStackTrace();
                sendJson(exchange, 500, "{\"error\":\"" + e.getMessage().replace("\"", "'") + "\"}");
            }
        });

        server.createContext("/api/orders", exchange -> {
            addCorsHeaders(exchange);
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(204, -1);
                return;
            }
            try {
                if ("POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                    String body = readBody(exchange);
                    String orderCode = extractJsonString(body, "orderCode");
                    String custName = extractJsonString(body, "customerName");
                    String custEmail = extractJsonString(body, "customerEmail");
                    String custPhone = extractJsonString(body, "customerPhone");
                    String address = extractJsonString(body, "shippingAddress");
                    double total = extractJsonNumber(body, "totalAmount", 0.0);

                    List<String[]> items = extractOrderItems(body);
                    long orderId = orderReviewDAO.saveOrder(orderCode, custName, custEmail, custPhone, address, total, items);
                    sendJson(exchange, 201, "{\"orderId\":" + orderId + ",\"status\":\"SAVED\"}");
                }
            } catch (Exception e) {
                e.printStackTrace();
                sendJson(exchange, 500, "{\"error\":\"" + e.getMessage().replace("\"", "'") + "\"}");
            }
        });

        server.createContext("/api/reviews", exchange -> {
            addCorsHeaders(exchange);
            String method = exchange.getRequestMethod();
            if ("OPTIONS".equalsIgnoreCase(method)) {
                exchange.sendResponseHeaders(204, -1);
                return;
            }
            try {
                if ("GET".equalsIgnoreCase(method)) {
                    sendJson(exchange, 200, orderReviewDAO.getAllReviewsJson());
                } else if ("POST".equalsIgnoreCase(method)) {
                    String body = readBody(exchange);
                    long productId = (long) extractJsonNumber(body, "productId", 1);
                    String userName = extractJsonString(body, "userName");
                    int rating = (int) extractJsonNumber(body, "rating", 5);
                    String headline = extractJsonString(body, "headline");
                    String comment = extractJsonString(body, "comment");

                    orderReviewDAO.addReview(productId, userName, rating, headline, comment);
                    sendJson(exchange, 201, "{\"status\":\"Review saved\"}");
                }
            } catch (Exception e) {
                e.printStackTrace();
                sendJson(exchange, 500, "{\"error\":\"" + e.getMessage().replace("\"", "'") + "\"}");
            }
        });

        server.createContext("/api/enquiries", exchange -> {
            addCorsHeaders(exchange);
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(204, -1);
                return;
            }
            try {
                if ("POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                    String body = readBody(exchange);
                    String name = extractJsonString(body, "name");
                    String email = extractJsonString(body, "email");
                    String requirement = extractJsonString(body, "requirement");

                    orderReviewDAO.saveEnquiry(name, email, requirement);
                    sendJson(exchange, 201, "{\"status\":\"Enquiry saved\"}");
                }
            } catch (Exception e) {
                e.printStackTrace();
                sendJson(exchange, 500, "{\"error\":\"" + e.getMessage().replace("\"", "'") + "\"}");
            }
        });

        server.setExecutor(null);
        server.start();
        System.out.println("✅ RCB Java JDBC Backend Server running on http://localhost:8080");
    }

    private static void addCorsHeaders(HttpExchange exchange) {
        exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        exchange.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        exchange.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    }

    private static void sendJson(HttpExchange exchange, int status, String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private static String readBody(HttpExchange exchange) throws IOException {
        try (BufferedReader br = new BufferedReader(new InputStreamReader(exchange.getRequestBody(), StandardCharsets.UTF_8))) {
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = br.readLine()) != null) sb.append(line);
            return sb.toString();
        }
    }

    private static String extractJsonString(String json, String key) {
        Pattern p = Pattern.compile("\"" + key + "\"\\s*:\\s*\"((?:[^\"\\\\]|\\\\.)*)\"");
        Matcher m = p.matcher(json);
        if (m.find()) {
            return m.group(1).replace("\\\"", "\"").replace("\\\\", "\\");
        }
        return "";
    }

    private static double extractJsonNumber(String json, String key, double fallback) {
        Pattern p = Pattern.compile("\"" + key + "\"\\s*:\\s*([0-9.]+)");
        Matcher m = p.matcher(json);
        if (m.find()) {
            try {
                return Double.parseDouble(m.group(1));
            } catch (NumberFormatException ignored) {}
        }
        return fallback;
    }

    private static List<String[]> extractOrderItems(String json) {
        List<String[]> list = new ArrayList<>();
        int itemsIdx = json.indexOf("\"items\"");
        if (itemsIdx == -1) return list;

        int arrStart = json.indexOf("[", itemsIdx);
        int arrEnd = json.indexOf("]", arrStart);
        if (arrStart == -1 || arrEnd == -1) return list;

        String itemsArray = json.substring(arrStart + 1, arrEnd);
        Matcher objMatcher = Pattern.compile("\\{[^{}]+\\}").matcher(itemsArray);
        while (objMatcher.find()) {
            String obj = objMatcher.group();
            String productId = String.valueOf((long) extractJsonNumber(obj, "productId", 1));
            String productName = extractJsonString(obj, "productName");
            String quantity = String.valueOf((int) extractJsonNumber(obj, "quantity", 1));
            String unitPrice = String.valueOf(extractJsonNumber(obj, "unitPrice", 0.0));
            list.add(new String[]{productId, productName, quantity, unitPrice});
        }
        return list;
    }
}