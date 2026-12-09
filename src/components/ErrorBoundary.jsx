import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("Storefront ErrorBoundary caught:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="alert alert-danger m-4 text-center shadow-sm">
          <h5 className="fw-bold">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>Something went wrong in this section.
          </h5>
          <p className="small mb-3">The rest of the RCB CHAMPIONS Store is still running safely.</p>
          <button
            className="btn btn-dark btn-sm"
            onClick={() => this.setState({ hasError: false })}
          >
            Reload Section
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}