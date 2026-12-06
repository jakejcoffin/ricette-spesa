import { useEffect } from 'react';
import { HashRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { SessionProvider, useSession } from './data/session';
import { DataProvider, useData } from './data/store';
import { Icon, Spinner, ToastHost } from './components/ui';
import Home from './screens/Home';
import ShoppingList from './screens/ShoppingList';
import Recipes from './screens/Recipes';
import RecipeDetail from './screens/RecipeDetail';
import RecipeEditor from './screens/RecipeEditor';
import Cards from './screens/Cards';
import Settings from './screens/Settings';
import { Join, SignIn, SetupHousehold } from './screens/Onboarding';

export default function App() {
  return (
    <HashRouter>
      <SessionProvider>
        <Gate />
        <ToastHost />
      </SessionProvider>
    </HashRouter>
  );
}

function Gate() {
  const { status } = useSession();
  const loc = useLocation();
  if (loc.pathname.startsWith('/join/')) {
    return (
      <Routes>
        <Route path="/join/:code" element={<Join />} />
      </Routes>
    );
  }
  if (status === 'loading')
    return (
      <div className="center-screen">
        <Spinner dark />
      </div>
    );
  if (status === 'signedOut') return <SignIn />;
  if (status === 'noHousehold') return <SetupHousehold />;
  return (
    <DataProvider>
      <Shell />
    </DataProvider>
  );
}

function Shell() {
  const loc = useLocation();
  const hideNav = /\/(nuova|modifica)$/.test(loc.pathname);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);
  return (
    <div className={'app' + (loc.pathname === '/spesa' ? ' wide' : '')}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/spesa" element={<ShoppingList />} />
        <Route path="/ricette" element={<Recipes />} />
        <Route path="/ricette/nuova" element={<RecipeEditor />} />
        <Route path="/ricette/:id" element={<RecipeDetail />} />
        <Route path="/ricette/:id/modifica" element={<RecipeEditor />} />
        <Route path="/carte" element={<Cards />} />
        <Route path="/carte/:id" element={<Cards />} />
        <Route path="/impostazioni" element={<Settings />} />
        <Route path="*" element={<Home />} />
      </Routes>
      {!hideNav && <BottomNav />}
    </div>
  );
}

function BottomNav() {
  const { items } = useData();
  const toBuy = items.filter((i) => !i.checked).length;
  return (
    <nav className="bottom-nav">
      <NavLink to="/" end>
        <Icon.home />
        Home
      </NavLink>
      <NavLink to="/ricette">
        <Icon.book />
        Ricette
      </NavLink>
      <NavLink to="/spesa">
        <Icon.cart />
        Spesa
        {toBuy > 0 && <span className="count">{toBuy}</span>}
      </NavLink>
      <NavLink to="/carte">
        <Icon.card />
        Carte
      </NavLink>
    </nav>
  );
}
