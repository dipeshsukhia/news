import type { PropsWithChildren } from "react";
import Container from "react-bootstrap/Container";
import { Link } from "react-router";
import ScrollButton from "./ScrollButton";
import NavBar from "./NavBar";
import { LoadProgressProvider } from "../../context/LoadProgressProvider";
import { CountryProvider } from "../../context/CountryProvider";
import { ArchiveProvider } from "../../context/ArchiveProvider";

const Layout = ({ children }: PropsWithChildren) => {
  return (
    <LoadProgressProvider>
      <CountryProvider>
        <ArchiveProvider>
          <div className="site-frame">
            <NavBar />
            <main className="site-main">
              <Container className="site-shell">
                {children}
              </Container>
            </main>
            <ScrollButton />
            <footer className="site-footer">
              <Container className="site-shell footer-inner">
                <span>© {new Date().getFullYear()} Top News</span>
                <span>Made by <Link to="https://dipeshsukhia.github.io/" target="_blank" rel="noopener noreferrer">Dipesh Sukhia</Link></span>
              </Container>
            </footer>
          </div>
        </ArchiveProvider>
      </CountryProvider>
    </LoadProgressProvider>
  );
};

export default Layout;
