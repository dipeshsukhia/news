import React, { useEffect, useState } from "react";
import Button from "react-bootstrap/Button";

const ScrollButton = () => {
  const [visible, setVisible] = useState(false);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    const toggleVisible = () => setVisible(document.documentElement.scrollTop > 300);
    window.addEventListener("scroll", toggleVisible, { passive: true });
    return () => window.removeEventListener("scroll", toggleVisible);
  }, []);

  return (
    <div
      className={`position-fixed end-0 mx-2 cursor-pointer ${
        visible ? "d-block" : "d-none"
      }`}
      style={{
        bottom: "50px",
      }}
    >
      <Button
        variant="dark"
        onClick={scrollToTop}
        className="rounded-circle border-5"
      >
        &#8593;
      </Button>
    </div>
  );
};

export default ScrollButton;
