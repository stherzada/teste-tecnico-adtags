import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import Footer from '../../components/Footer/Footer';

afterEach(() => {
  vi.useRealTimers();
});

describe('Footer', () => {
  it('mostra o ano atual no aviso de direitos', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2031-03-15T12:00:00Z') });

    render(<Footer />);

    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      '© 1996-2031 UOL - O melhor conteúdo - Todos os direitos reservados.',
    );
  });
});
