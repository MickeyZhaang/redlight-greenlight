import styled from 'styled-components';
import { ColorLab } from '@project/components/ColorLab';
import { GlobalStyle, theme } from '@project/themes';

export function App() {
  return (
    <Page>
      <GlobalStyle />
      <ColorLab />
    </Page>
  );
}

const Page = styled.main`
  min-height: 100vh;
  padding: ${theme.space.xl};
  background: ${theme.color.canvas};
`;
