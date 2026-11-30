import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Form from "react-bootstrap/Form";
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";
import { NavLink, useLocation } from "react-router";
import categories from "../../data/categories.json";
import { useCountry } from "../../context/CountryProvider";
import { useArchive } from "../../context/ArchiveProvider";
import { availableArchiveDates } from "../../data/archiveDates";

const titleCase = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
const monthName = (value: string) => new Date(2000, Number(value) - 1, 1).toLocaleString("en", { month: "long" });

const NavBar = () => {
  const { country, setcountry, countries } = useCountry();
  const { pathname } = useLocation();
  const { index, indexLoading, year, month, setYear, setMonth } = useArchive();
  const category = categories.find((item) => pathname.replace(/\/+$/, "") === `/${item}`);
  const feed = category ? `${country}-${category}` : "global";
  const availableMonths = index?.feeds?.[feed]?.months || {};
  const dates = availableArchiveDates(availableMonths);
  const years = [...new Set(dates.map((date) => date.slice(0, 4)))];
  const monthsInYear = dates.filter((date) => date.startsWith(`${year}-`));
  const navbarToggle = useRef<HTMLButtonElement>(null);
  const toolbar = useRef<HTMLDivElement>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useLayoutEffect(() => {
    if (!index || !year) return;
    const feedMonths = index.feeds?.[feed]?.months || {};
    const feedDates = availableArchiveDates(feedMonths);
    const feedYears = [...new Set(feedDates.map((date) => date.slice(0, 4)))];
    if (!feedDates.length) {
      setYear("");
      setMonth("");
    } else if (!feedYears.includes(year)) {
      setYear(feedDates[0].slice(0, 4));
      setMonth(feedDates[0].slice(5));
    } else if (!feedDates.includes(`${year}-${month}`)) {
      setMonth(feedDates.find((date) => date.startsWith(`${year}-`))?.slice(5) || "");
    }
  }, [feed, index, year, month, setYear, setMonth]); // Feed change must select a valid archive period.

  useEffect(() => {
    if (!filtersOpen) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!toolbar.current?.contains(event.target as Node)) setFiltersOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFiltersOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [filtersOpen]);

  const collapseNavBar = () => {
    setFiltersOpen(false);
    if (window.innerWidth < 1200 && navbarToggle.current?.getAttribute("aria-expanded") === "true") {
      navbarToggle.current.click();
    }
  };

  const selectYear = (selectedYear: string) => {
    setYear(selectedYear);
    setMonth(selectedYear ? dates.find((date) => date.startsWith(`${selectedYear}-`))?.slice(5) || "" : "");
  };

  return (
    <header className="site-header">
      <Navbar expand="xl" bg="dark" data-bs-theme="dark" className="site-navbar">
        <Container className="site-shell">
          <NavLink className="navbar-brand site-brand" to="/" onClick={collapseNavBar}>
            {import.meta.env.VITE_APP_NAME || "Top News"}<span aria-hidden="true">.</span>
          </NavLink>
          <Navbar.Toggle ref={navbarToggle} aria-controls="category-navigation" aria-label="Toggle categories" />
          <Navbar.Collapse id="category-navigation">
            <Nav className="category-nav ms-xl-auto" aria-label="News categories">
              {categories.map((item) => (
                <Nav.Item key={item}>
                  <NavLink className="nav-link" to={`/${item}`} onClick={collapseNavBar}>
                    {titleCase(item)}
                  </NavLink>
                </Nav.Item>
              ))}
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>
      <div className="archive-toolbar" ref={toolbar}>
        <Container className="site-shell toolbar-inner">
          <div className="toolbar-title">
            <span className="toolbar-kicker">Browse archive</span>
          </div>
          <button type="button" className="filter-toggle" aria-expanded={filtersOpen}
            aria-controls="archive-filter-controls" onClick={() => setFiltersOpen((open) => !open)}>
            <span>{category ? `${country === "in" ? "India" : "US"} · ` : ""}{year && month ? `${monthName(month)} ${year}` : "Latest"}</span>
            <span className="filter-toggle-chevron" aria-hidden="true">⌄</span>
          </button>
          <Form id="archive-filter-controls" className={`archive-controls${filtersOpen ? " is-open" : ""}`} aria-label="Filter news archive">
            {category && (
              <Form.Group className="filter-field filter-field-country" controlId="countrySelector">
                <Form.Label>Edition</Form.Label>
                <Form.Select aria-label="News country" value={country} onChange={(event) => setcountry(event.target.value)}>
                  {countries.map((item) => (
                    <option value={item} key={item}>{item === "in" ? "India" : "United States"}</option>
                  ))}
                </Form.Select>
              </Form.Group>
            )}
            <Form.Group className="filter-field" controlId="yearSelector">
              <Form.Label>Year</Form.Label>
              <Form.Select aria-label="News year" value={year} disabled={indexLoading || !index}
                onChange={(event) => selectYear(event.target.value)}>
                <option value="">Latest</option>
                {years.map((item) => <option value={item} key={item}>{item}</option>)}
              </Form.Select>
            </Form.Group>
            <Form.Group className="filter-field filter-field-month" controlId="monthSelector">
              <Form.Label>Month</Form.Label>
              <Form.Select aria-label="News month" value={month} disabled={!year || indexLoading || !index}
                onChange={(event) => { setMonth(event.target.value); setFiltersOpen(false); }}>
                {!year && <option value="">Choose a year</option>}
                {monthsInYear.map((date) => (
                  <option value={date.slice(5)} key={date}>{monthName(date.slice(5))}</option>
                ))}
              </Form.Select>
            </Form.Group>
            {year && <button type="button" className="latest-link" onClick={() => { selectYear(""); setFiltersOpen(false); }}>View latest</button>}
          </Form>
        </Container>
      </div>
    </header>
  );
};

export default NavBar;
