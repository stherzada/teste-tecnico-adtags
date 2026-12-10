import { useBannerScript } from '../features/banner/useBannerScript';
import { useBannerStatus } from '../features/banner/useBannerStatus';
import styles from './HomePage.module.scss';

const BANNER_DEMO_URL = '/banner-demo/';

export function HomePage() {
  useBannerScript();
  const status = useBannerStatus();

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div className={styles.titles}>
          <h1>Banner GPT</h1>
          <p>
            Esta página roda o script <code>banner-gpt.js</code> da Questão 2, como faria uma página
            qualquer: o banner flutua na tela e é atualizado a cada 30 segundos.
          </p>
        </div>
        <a
          className={styles.openDemo}
          href={BANNER_DEMO_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          Abrir a demonstração em HTML puro
        </a>
      </div>

      <dl className={styles.status}>
        <div>
          <dt>Formato entregue</dt>
          <dd>{status.format ?? (status.noAdArrived ? 'nenhum' : 'carregando…')}</dd>
        </div>
        <div>
          <dt>Refreshes</dt>
          <dd>{status.refreshes}</dd>
        </div>
        <div>
          <dt>Próximo refresh</dt>
          <dd>{status.nextRefreshIn === null ? '–' : `${status.nextRefreshIn}s`}</dd>
        </div>
      </dl>

      <div role="status">
        {status.noAdArrived && (
          <p className={styles.noAd}>
            <strong>Nenhum anúncio chegou até agora.</strong> Bloqueadores de anúncio e a proteção
            contra rastreamento do navegador costumam impedir a GPT de buscar anúncios em{' '}
            <code>securepubads.g.doubleclick.net</code>. Desative o bloqueador para{' '}
            <code>localhost</code> ou abra numa janela anônima sem extensões e recarregue a página.
          </p>
        )}
      </div>

      <section className={styles.howTo} aria-labelledby="como-testar">
        <h2 id="como-testar">Como testar</h2>
        <ul>
          <li>
            Com a janela a partir de 768px de largura, o banner é o <strong>728x90</strong>, fixo e
            colado na parte de baixo.
          </li>
          <li>
            Diminua a janela para menos de 768px: o banner troca na hora para o{' '}
            <strong>300x250</strong>, no canto inferior direito, a 20px da borda.
          </li>
          <li>
            Ao sair desta página, o banner é removido. Ele só aparece aqui, sem cobrir a tela de
            Contas.
          </li>
          <li>
            <a href="/?banner_debug=1">Recarregar com logs no console</a> (
            <code>?banner_debug=1</code>).
          </li>
        </ul>
      </section>
    </div>
  );
}
