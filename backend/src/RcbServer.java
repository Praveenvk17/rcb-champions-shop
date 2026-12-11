import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.*;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.Executors;
import java.util.regex.*;

public class RcbServer {

    @FunctionalInterface
    interface ApiHandler {
        void handle(HttpExchange exchange, String method) throws Exception;
    }

    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress(8080), 0);
        ProductDAO productDAO = new ProductDAO();
        OrderAndReviewDAO orderReviewDAO = new OrderAndReviewDAO();

        // 1. Health Check
        route(server, "/", (ex, method) ->
            sendJson(ex, 200, "{\"status\":\"RCB Java JDBC Server Live\",\"endpoints\":[\"/api/products\",\"/api/orders\",\"/api/reviews\",\"/api/enquiries\"]}")
        );

        // 2. Products CRUD
        route(server, "/api/products", (ex, method) -> {
            switch (method) {
                case "GET" -> sendJson(ex, 200, productDAO.getAllProductsJson());
                case "POST" -> {
                    String b = readBody(ex);
                    double price = extractNum(b, "price", 1000.0);
                    long id = productDAO.addProduct(
                        extractStr(b, "name"), extractStr(b, "brand"), extractStr(b, "category"),
                        extractStr(b, "spec"), extractNum(b, "mrp", price), price,
                        extractNum(b, "rating", 4.8), extractStr(b, "img"),
                        extractStr(b, "fallbackType"), extractStr(b, "fallbackColor")
                    );
                    sendJson(ex, 201, "{\"id\":" + id + ",\"message\":\"Product added\"}");
                }
                case "PUT" -> {
                    String b = readBody(ex);
                    double price = extractNum(b, "price", 1000.0);
                    productDAO.updateProduct(
                        (long) extractNum(b, "id", -1), extractStr(b, "name"), extractStr(b, "brand"),
                        extractStr(b, "category"), extractStr(b, "spec"), extractNum(b, "mrp", price),
                        price, extractNum(b, "rating", 4.8), extractStr(b, "img")
                    );
                    sendJson(ex, 200, "{\"message\":\"Product updated\"}");
                }
                case "DELETE" -> {
                    String idStr = extractQueryId(ex.getRequestURI().getQuery());
                    if (idStr == null) { sendJson(ex, 400, "{\"error\":\"Missing product id\"}"); return; }
                    productDAO.deleteProduct(Long.parseLong(idStr));
                    sendJson(ex, 200, "{\"message\":\"Product deleted\"}");
                }
            }
        });

        // 3. Orders
        route(server, "/api/orders", (ex, method) -> {
            if ("POST".equals(method)) {
                String b = readBody(ex);
                long orderId = orderReviewDAO.saveOrder(
                    extractStr(b, "orderCode"), extractStr(b, "customerName"), extractStr(b, "customerEmail"),
                    extractStr(b, "customerPhone"), extractStr(b, "shippingAddress"),
                    extractNum(b, "totalAmount", 0.0), extractOrderItems(b)
                );
                sendJson(ex, 201, "{\"orderId\":" + orderId + ",\"status\":\"SAVED\"}");
            }
        });

        // 4. Reviews
        route(server, "/api/reviews", (ex, method) -> {
            if ("GET".equals(method)) {
                sendJson(ex, 200, orderReviewDAO.getAllReviewsJson());
            } else if ("POST".equals(method)) {
                String b = readBody(ex);
                orderReviewDAO.addReview(
                    (long) extractNum(b, "productId", 1), extractStr(b, "userName"),
                    (int) extractNum(b, "rating", 5), extractStr(b, "headline"), extractStr(b, "comment")
                );
                sendJson(ex, 201, "{\"status\":\"Review saved\"}");
            }
        });

        // 5. Enquiries
        route(server, "/api/enquiries", (ex, method) -> {
            if ("POST".equals(method)) {
                String b = readBody(ex);
                orderReviewDAO.saveEnquiry(extractStr(b, "name"), extractStr(b, "email"), extractStr(b, "requirement"));
                sendJson(ex, 201, "{\"status\":\"Enquiry saved\"}");
            }
        });

        server.setExecutor(Executors.newCachedThreadPool());
        server.start();
        System.out.println("✅ RCB Java JDBC Backend Server running on http://localhost:8080");
    }

    private static void route(HttpServer server, String path, ApiHandler handler) {
        server.createContext(path, ex -> {
            ex.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
            ex.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
            ex.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type, Authorization");
            String method = ex.getRequestMethod().toUpperCase();
            if ("OPTIONS".equals(method)) { ex.sendResponseHeaders(204, -1); return; }
            try {
                handler.handle(ex, method);
            } catch (Exception e) {
                e.printStackTrace();
                String msg = e.getMessage() != null ? e.getMessage().replace("\"", "'") : "Server error";
                sendJson(ex, 500, "{\"error\":\"" + msg + "\"}");
            }
        });
    }

    private static void sendJson(HttpExchange ex, int status, String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        ex.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = ex.getResponseBody()) { os.write(bytes); }
    }

    private static String readBody(HttpExchange ex) throws IOException {
        return new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
    }

    private static String extractStr(String json, String key) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*\"((?:[^\"\\\\]|\\\\.)*)\"").matcher(json);
        return m.find() ? m.group(1).replace("\\\"", "\"").replace("\\\\", "\\") : "";
    }

    private static double extractNum(String json, String key, double fallback) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*([0-9.]+)").matcher(json);
        if (m.find()) {
            try { return Double.parseDouble(m.group(1)); } catch (NumberFormatException ignored) {}
        }
        return fallback;
    }

    private static String extractQueryId(String query) {
        if (query == null) return null;
        Matcher m = Pattern.compile("(?:^|&)id=([0-9]+)").matcher(query);
        return m.find() ? m.group(1) : null;
    }

    private static List<String[]> extractOrderItems(String json) {
        List<String[]> list = new ArrayList<>();
        Matcher arrM = Pattern.compile("\"items\"\\s*:\\s*\\[(.*?)\\]", Pattern.DOTALL).matcher(json);
        if (!arrM.find()) return list;
        Matcher objM = Pattern.compile("\\{[^{}]+\\}").matcher(arrM.group(1));
        while (objM.find()) {
            String obj = objM.group();
            list.add(new String[]{
                String.valueOf((long) extractNum(obj, "productId", 1)),
                extractStr(obj, "productName"),
                String.valueOf((int) extractNum(obj, "quantity", 1)),
                String.valueOf(extractNum(obj, "unitPrice", 0.0))
            });
        }
        return list;
    }
}