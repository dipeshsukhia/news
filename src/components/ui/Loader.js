import React from "react";
import Spinner from 'react-bootstrap/Spinner';

const Loader = () => {
  return (
    <div className="text-center py-5" role="status" aria-label="Loading news">
      <Spinner animation="border" variant="primary" />
      <span className="visually-hidden">Loading news</span>
    </div>
  );
};

export default Loader;
