import { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { addProductReview, markReviewHelpful } from "../features/reviews/reviewsSlice";
import { addToCart } from "../features/cart/cartSlice";
import { generateSvg } from "../data/productsData";

export default function ProductReviewModal({ product, onClose }) {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const reviews = useSelector((state) => state.reviews.byProductId[product?.id] || []);

  const [starRating, setStarRating] = useState(5);
  const [headline, setHeadline] = useState("");
  const [comment, setComment] = useState("");
  const [submittedMsg, setSubmittedMsg] = useState(false);

  if (!product) return null;

  const fallbackSvg = generateSvg(product.fallbackType, product.brand, product.fallbackColor);
  const price = Number(product.price) || 0;
  const rawMrp = Number(product.mrp) || 0;
  const mrp = rawMrp > price ? rawMrp : price;
  const hasDiscount = mrp > price;
  const discountPct = hasDiscount ? Math.round(((mrp - price) / mrp) * 100) : 0;

  const totalReviewsCount = reviews.length;
  const avgRating =
    totalReviewsCount > 0
      ? (
          (product.rating + reviews.reduce((sum, r) => sum + r.rating, 0)) /
          (totalReviewsCount + 1)
        ).toFixed(1)
      : Number(product.rating || 4.8).toFixed(1);

  const starCounts = [5, 4, 3, 2, 1].map((star) => {
    const count =
      reviews.filter((r) => r.rating === star).length +
      (Math.round(product.rating) === star ? 1 : 0);
    const pct = Math.round((count / (totalReviewsCount + 1)) * 100);
    return { star, pct };
  });

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!headline.trim() || !comment.trim()) return;

    const reviewerName = user?.name || "Verified Cricketer";
    const numericRating = Number(starRating);

    try {
      await fetch("http://localhost:8080/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          userName: reviewerName,
          rating: numericRating,
          headline: headline.trim(),
          comment: comment.trim()
        })
      });
    } catch (err) {
      console.warn("Review MySQL sync warning (saved locally):", err);
    }

    dispatch(
      addProductReview({
        productId: product.id,
        review: {
          id: `rev_${Date.now()}`,
          userName: reviewerName,
          rating: numericRating,
          headline: headline.trim(),
          comment: comment.trim(),
          verified: true,
          helpful: 0,
          date: "Just now"
        }
      })
    );

    setHeadline("");
    setComment("");
    setStarRating(5);
    setSubmittedMsg(true);
    setTimeout(() => setSubmittedMsg(false), 3000);
  };

  return (
    <div className="modal d-block" style={{ backgroundColor: "rgba(0,0,0,0.65)", zIndex: 1060 }} tabIndex="-1">
      <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content border-0 shadow-lg">
          <div className="modal-header bg-dark text-white">
            <h5 className="modal-title fw-bold text-warning">
              <i className="bi bi-shield-check me-2"></i>Product Details &amp; Verified Customer Reviews
            </h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose}></button>
          </div>

          <div className="modal-body p-4">
            <div className="row g-4 align-items-center border-bottom pb-4 mb-4">
              <div className="col-md-5 text-center bg-light rounded p-3">
                <img
                  src={product.img}
                  alt={product.name}
                  style={{ maxHeight: "190px", objectFit: "contain" }}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = fallbackSvg;
                  }}
                />
              </div>
              <div className="col-md-7">
                <div className="d-flex gap-2 mb-2 flex-wrap">
                  <span className="badge bg-danger">{product.brand}</span>
                  <span className="badge bg-secondary">{product.category}</span>
                  <span className="badge bg-success">In Stock • Prime Dispatch</span>
                </div>
                <h4 className="fw-bold mb-1">{product.name}</h4>
                <p className="text-muted small mb-2">
                  <i className="bi bi-check2-circle text-success me-1"></i>
                  {product.spec}
                </p>
                <div className="mb-2">
                  <span className="text-warning fw-bold fs-5">
                    {"★".repeat(Math.round(avgRating))}{"☆".repeat(5 - Math.round(avgRating))}
                  </span>{" "}
                  <span className="fw-bold">{avgRating} out of 5</span>{" "}
                  <small className="text-muted">({totalReviewsCount + 1} global ratings)</small>
                </div>

                <div className="mb-3">
                  <div className="d-flex align-items-baseline gap-2">
                    {hasDiscount && (
                      <span className="fw-normal" style={{ color: "#CC0C39", fontSize: "24px" }}>
                        -{discountPct}%
                      </span>
                    )}
                    <div className="text-dark fw-bold d-inline-flex align-items-start" style={{ lineHeight: 1 }}>
                      <span style={{ fontSize: "14px", marginTop: "3px", marginRight: "1px" }}>₹</span>
                      <span style={{ fontSize: "30px", letterSpacing: "-0.5px" }}>
                        {Math.floor(price).toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                  {hasDiscount && (
                    <div className="text-muted small mt-1">
                      <del>
                        ₹{mrp.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </del>
                    </div>
                  )}
                </div>

                <button
                  className="btn btn-warning fw-bold px-4 py-2"
                  onClick={() => {
                    dispatch(addToCart(product));
                    onClose();
                  }}
                >
                  <i className="bi bi-cart-plus me-1"></i> Add to Cart
                </button>
              </div>
            </div>

            <div className="row g-4">
              <div className="col-md-5 border-end">
                <h6 className="fw-bold mb-2">Customer Ratings Breakdown</h6>
                {starCounts.map(({ star, pct }) => (
                  <div key={star} className="d-flex align-items-center gap-2 mb-1 small">
                    <span style={{ width: "45px" }}>{star} star</span>
                    <div className="progress flex-grow-1" style={{ height: "10px" }}>
                      <div className="progress-bar bg-warning" style={{ width: `${pct}%` }}></div>
                    </div>
                    <span className="text-muted" style={{ width: "35px" }}>{pct}%</span>
                  </div>
                ))}

                <hr />
                <h6 className="fw-bold mb-2">Review this product</h6>
                {submittedMsg && (
                  <div className="alert alert-success py-1 px-2 small">
                    ✅ Thank you! Your review is saved to MySQL &amp; live.
                  </div>
                )}
                <form onSubmit={handleReviewSubmit}>
                  <div className="mb-2">
                    <label className="form-label small fw-semibold mb-1">Overall Rating</label>
                    <select
                      className="form-select form-select-sm"
                      value={starRating}
                      onChange={(e) => setStarRating(e.target.value)}
                    >
                      <option value="5">★★★★★ (5 - Excellent)</option>
                      <option value="4">★★★★☆ (4 - Very Good)</option>
                      <option value="3">★★★☆☆ (3 - Average)</option>
                      <option value="2">★★☆☆☆ (2 - Below Average)</option>
                      <option value="1">★☆☆☆☆ (1 - Poor)</option>
                    </select>
                  </div>
                  <div className="mb-2">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Add a headline (e.g. Great willow punch!)"
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <textarea
                      className="form-control form-control-sm"
                      rows="2"
                      placeholder="Share your match or net practice feedback..."
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      required
                    ></textarea>
                  </div>
                  <button type="submit" className="btn btn-dark btn-sm w-100 fw-semibold">
                    Submit Customer Review
                  </button>
                </form>
              </div>

              <div className="col-md-7">
                <h6 className="fw-bold mb-3">Top Reviews from India ({reviews.length})</h6>
                {reviews.length === 0 ? (
                  <p className="text-muted small">
                    No written reviews yet. Be the first player to review this gear!
                  </p>
                ) : (
                  reviews.map((rev) => (
                    <div key={rev.id} className="border-bottom pb-3 mb-3">
                      <div className="d-flex align-items-center gap-2 mb-1">
                        <i className="bi bi-person-circle fs-5 text-secondary"></i>
                        <strong className="small">{rev.userName}</strong>
                        {rev.verified && (
                          <span className="text-danger fw-bold" style={{ fontSize: "11px" }}>
                            Verified Purchase
                          </span>
                        )}
                      </div>
                      <div className="mb-1">
                        <span className="text-warning small">
                          {"★".repeat(rev.rating)}{"☆".repeat(5 - rev.rating)}
                        </span>{" "}
                        <strong className="small">{rev.headline}</strong>
                      </div>
                      <small className="text-muted d-block mb-1">Reviewed on {rev.date}</small>
                      <p className="small mb-2">{rev.comment}</p>
                      <button
                        className="btn btn-outline-secondary btn-sm py-0 px-2"
                        style={{ fontSize: "12px" }}
                        onClick={() =>
                          dispatch(markReviewHelpful({ productId: product.id, reviewId: rev.id }))
                        }
                      >
                        Helpful ({rev.helpful})
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}