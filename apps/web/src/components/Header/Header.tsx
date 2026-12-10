import React from 'react';
import { Link, NavLink } from 'react-router-dom';

import { Icons } from '../Icons/Icons';
import styles from './styles.module.scss';
import logo from '/logo-adTags.png';

const navItems = [
  { to: '/', label: 'Home', end: true },
  { to: '/contas', label: 'Contas', end: false },
  { to: '/templates', label: 'Templates', end: false },
];

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? styles.active : undefined;

const Header: React.FC = () => {
  return (
    <header className={styles.container}>
      <div className={styles.content}>
        <Link to="/">
          <img src={logo} alt="UOL AdTags, página inicial" />
        </Link>

        <nav aria-label="Principal">
          <ul>
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.end} className={navLinkClass}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <Link to="/" className={styles.signOut}>
        {Icons.IcLogout}
        <span>Sair</span>
      </Link>
    </header>
  );
};

export default Header;
