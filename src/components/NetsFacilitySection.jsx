export default function NetsFacilitySection() {
  return (
    <section className="py-5 bg-dark text-white border-top border-bottom border-danger" id="netsFacility">
      <div className="container">
        <div className="row align-items-center g-4">
          <div className="col-lg-6">
            <span className="badge bg-danger px-3 py-2 fw-bold mb-3">GROUND & ACADEMY INFRASTRUCTURE</span>
            <h2 className="fw-bold mb-3">Custom Cricket Nets & Practice Pitch Setup</h2>
            <p className="text-secondary">
              UV-stabilized, high-tenacity 3mm nylon braided nets and heavy high-density turf mats designed for club nets, school academies, rooftop cages, and backyard box cricket setups.
            </p>
            <div className="row g-3 mt-2">
              <div className="col-sm-6">
                <div className="p-3 bg-secondary bg-opacity-25 rounded border border-secondary">
                  <h6 className="fw-bold text-warning mb-1">
                    <i className="bi bi-bounding-box me-1"></i> Box Net Enclosures
                  </h6>
                  <small className="text-secondary">
                    Weather-resistant, shock-absorbing perimeter nets with steel wire fittings.
                  </small>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="p-3 bg-secondary bg-opacity-25 rounded border border-secondary">
                  <h6 className="fw-bold text-warning mb-1">
                    <i className="bi bi-shield-shaded me-1"></i> Turf Practice Mats
                  </h6>
                  <small className="text-secondary">
                    Standard 66ft & half-pitch 33ft high-density artificial turf with true bounce.
                  </small>
                </div>
              </div>
            </div>
          </div>
          <div className="col-lg-6 text-center">
            <div className="border border-secondary rounded-4 p-4 bg-black bg-opacity-50">
              <h4 className="text-warning fw-bold mb-2">Ground & Academy Quotation</h4>
              <p className="small text-secondary mb-4">
                Request tailored quotes for poles, boundary ropes, turf mats, or batting cages.
              </p>
              <a href="#contactSection" className="btn btn-warning fw-bold px-4 py-2">
                Enquire Net Solutions
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}