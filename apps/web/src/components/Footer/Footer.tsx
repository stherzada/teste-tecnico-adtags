import React from 'react';

import styles from './styles.module.scss';

const Footer: React.FC = () => {
  return (
    <footer className={styles.container}>
      <p>
        © 1996-{new Date().getFullYear()} UOL - O melhor conteúdo - Todos os direitos reservados.
      </p>
    </footer>
  );
};

export default Footer;
