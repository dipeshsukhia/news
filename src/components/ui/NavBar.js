import React, { useRef } from "react";
import Form from "react-bootstrap/Form";
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";
import { NavLink, useLocation } from "react-router-dom";
import categories from "../../data/categories.json";
import { useCountry } from "../../context/CountryProvider";
import { useArchive } from "../../context/ArchiveProvider";

const NavBar = () => {
  const { country, setcountry, countries } = useCountry();
  const { pathname } = useLocation();
  const { index, indexLoading, year, month, setYear, setMonth } = useArchive();
  const category = categories.find((item) => pathname.replace(/\/+$/, "") === `/${item}`);
  const feed = category ? `${country}-${category}` : "global";
  const availableMonths = index?.feeds?.[feed]?.months || {};
  const years = [...new Set(Object.keys(index?.feeds || {}).flatMap((name) =>
    Object.keys(index.feeds[name].months).map((value) => value.slice(0, 4))
  ))].sort().reverse();
  const monthsInYear = Object.keys(availableMonths).filter((value) => value.startsWith(`${year}-`)).sort().reverse();
  const navbarCollapse = useRef();
  const collapseNavBar = () => window.innerWidth < 992 && navbarCollapse.current.click();
  const capitalizeFirstLetter = (string) => string.charAt(0).toUpperCase() + string.slice(1);
  
  return (
    <Navbar expand="lg" sticky="top" bg="dark" data-bs-theme="dark">
      <Container fluid>
        <NavLink className="navbar-brand" to="/">
          {process.env.REACT_APP_NAME}
        </NavLink>
        <Navbar.Toggle ref={navbarCollapse} aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="me-auto">
            {categories.map((category) => {
              return (
                <Nav.Item key={category}>
                  <NavLink className="nav-link" to={`/${category}`} onClick={collapseNavBar}>
                    {capitalizeFirstLetter(category)}
                  </NavLink>
                </Nav.Item>
              );
            })}
          </Nav>
          <Form className="d-flex align-items-center gap-2 flex-wrap">
            <Form.Label htmlFor="yearSelector" className="mb-0 text-white">Year</Form.Label>
            <Form.Select id="yearSelector" aria-label="News year" className="bg-dark text-white w-auto"
              value={year} disabled={indexLoading || !index}
              onChange={(event) => {
                const selectedYear = event.target.value;
                setYear(selectedYear);
                const available = Object.keys(availableMonths).filter((value) => value.startsWith(`${selectedYear}-`)).sort().reverse();
                setMonth(selectedYear ? (available[0]?.slice(5) || "12") : "");
              }}>
              <option value="">Latest</option>
              {years.map((value) => <option value={value} key={value}>{value}</option>)}
            </Form.Select>
            <Form.Label htmlFor="monthSelector" className="mb-0 text-white">Month</Form.Label>
            <Form.Select id="monthSelector" aria-label="News month" className="bg-dark text-white w-auto"
              value={month} disabled={!year || indexLoading || !index}
              onChange={(event) => setMonth(event.target.value)}>
              {!year && <option value="">Select year</option>}
              {year && Array.from({ length: 12 }, (_, number) => {
                const value = String(number + 1).padStart(2, "0");
                return <option value={value} key={value}>
                  {new Date(2000, number, 1).toLocaleString("en", { month: "long" })}
                  {monthsInYear.includes(`${year}-${value}`) ? "" : " (no news)"}
                </option>;
              })}
            </Form.Select>
            {category && <>
            <Form.Label htmlFor="countrySelector" className="mb-0 text-white">Country</Form.Label>
            <Form.Select
              id="countrySelector"
              aria-label="News country"
              className="bg-dark text-white"
              style={{ width: "auto" }}
              onChange={(e) => {setcountry(e.target.value); collapseNavBar();}}
              value={country}
            >
              {countries.map((country) => {
                return (
                  <option value={country} key={country}>
                    {country.toUpperCase()}
                  </option>
                );
              })}
            </Form.Select>
            </>}
          </Form>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default NavBar;
