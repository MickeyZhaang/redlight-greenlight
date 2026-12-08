import styled from 'styled-components';
import { useApiStatus } from '@project/client';
import { TemplateCard } from '@project/components/TemplateCard';
import { GlobalStyle, theme } from '@project/themes';

export function App() {
  const apiStatus = useApiStatus();

  return (
    <Page>
      <GlobalStyle />
      <TemplateCard apiStatus={apiStatus} />
    </Page>
  );
}

const Page = styled.main`
  display: grid;
  min-height: 100vh;
  padding: ${theme.space.xl};
  background: ${theme.color.canvas};
  place-items: center;
`;
