import Layout from "./components/ui/Layout";
import News from "./components/news/News";
import { Routes, Route } from "react-router";
import categories from "./data/categories.json";
import NotFound404 from "./components/ui/NotFound404";
import RouteSeo from "./components/ui/RouteSeo";


const App = () => {
  return (    
      <Layout>
        <RouteSeo />
        <Routes>
          <Route
            path="/"
            element={<News key="home" />}
          />
          {categories.map((category) => {
            return (
              <Route
                path={`/${category}`}
                key={category}
                element={
                  <News
                    key={category}
                    category={category}
                  />
                }
              />
            );
          })}
          <Route
            path="*"
            element={<NotFound404/>}
          />
        </Routes>
        
      </Layout>
  );
};

export default App;
