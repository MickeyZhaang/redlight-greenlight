import { useCallback, useEffect, useState } from 'react';
import styled from 'styled-components';
import {
  colors,
  getColor,
  getSettings,
  requestColor,
  updateSettings,
  type Color,
  type ColorState,
  type Settings,
} from '@project/client/color';
import { theme } from '@project/themes';

type RequestStatus =
  'loading' | 'idle' | 'pending' | 'confirmed' | 'unknown' | 'error';
type Event = {
  id: string;
  source: 'client' | 'server';
  message: string;
  time: string;
};
type Operation = { color: Color; requestId: string };

const clientTimeoutMs = 2_000;
const initialState: ColorState = { color: 'blue', version: 0 };

export function ColorLab() {
  const [confirmed, setConfirmed] = useState<ColorState>(initialState);
  const [settings, setSettings] = useState<Settings>({ responseDelayMs: 0 });
  const [status, setStatus] = useState<RequestStatus>('loading');
  const [operation, setOperation] = useState<Operation | null>(null);
  const [events, setEvents] = useState<Event[]>([]);

  const log = useCallback((source: Event['source'], message: string) => {
    setEvents((current) =>
      [
        {
          id: crypto.randomUUID(),
          source,
          message,
          time: new Date().toLocaleTimeString(),
        },
        ...current,
      ].slice(0, 20),
    );
  }, []);

  const refresh = useCallback(async () => {
    try {
      const next = await getColor();
      setConfirmed((current) =>
        next.version >= current.version ? next : current,
      );
      setStatus('idle');
      log(
        'server',
        `Refresh received ${next.color.toUpperCase()} at version ${next.version}.`,
      );
    } catch {
      setStatus('error');
      log('client', 'Refresh failed; the server could not be reached.');
    }
  }, [log]);

  useEffect(() => {
    Promise.all([getColor(), getSettings()])
      .then(([nextState, nextSettings]) => {
        setConfirmed(nextState);
        setSettings(nextSettings);
        setStatus('idle');
        log(
          'server',
          `Initial state is ${nextState.color.toUpperCase()} at version ${nextState.version}.`,
        );
      })
      .catch(() => {
        setStatus('error');
        log('client', 'Could not load the authoritative server state.');
      });
  }, [log]);

  useEffect(() => {
    const interval = window.setInterval(() => void refresh(), 5_000);
    return () => window.clearInterval(interval);
  }, [refresh]);

  const send = useCallback(
    async (nextOperation: Operation) => {
      setOperation(nextOperation);
      setStatus('pending');
      log(
        'client',
        `Sent ${nextOperation.color.toUpperCase()} with operation ${nextOperation.requestId.slice(0, 8)}.`,
      );
      const controller = new AbortController();
      const timeout = window.setTimeout(
        () => controller.abort(),
        clientTimeoutMs,
      );

      try {
        const result = await requestColor(
          nextOperation.color,
          nextOperation.requestId,
          controller.signal,
        );
        setConfirmed((current) =>
          result.version >= current.version ? result : current,
        );
        setStatus('confirmed');
        log(
          'server',
          `${result.applied ? 'Committed' : 'Replayed'} ${result.color.toUpperCase()} at version ${result.version}.`,
        );
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          setStatus('unknown');
          log(
            'client',
            'Timed out; the server may still have committed this operation.',
          );
        } else {
          setStatus('error');
          log('client', 'Request failed before a confirmation was received.');
        }
      } finally {
        window.clearTimeout(timeout);
      }
    },
    [log],
  );

  const changeDelay = async (responseDelayMs: number) => {
    const next = { responseDelayMs };
    setSettings(next);
    try {
      await updateSettings(next);
      log('server', `Response delay set to ${responseDelayMs}ms.`);
    } catch {
      log(
        'client',
        'Delay update failed; the displayed setting may not match the server.',
      );
    }
  };

  return (
    <Shell>
      <Header>
        <div>
          <Eyebrow>Distributed Color Lab</Eyebrow>
          <Title>One color. Many possible truths.</Title>
        </div>
        <Refresh onClick={() => void refresh()}>Refresh from server</Refresh>
      </Header>
      <Intro>
        Browser state is not the source of truth. The swatch changes only after
        a server confirmation or refresh.
      </Intro>
      <Grid>
        <Panel>
          <SectionLabel>Choose a color</SectionLabel>
          <Buttons>
            {colors.map((color) => (
              <ColorButton
                $color={color}
                disabled={status === 'pending'}
                key={color}
                onClick={() =>
                  void send({ color, requestId: crypto.randomUUID() })
                }
              >
                {color}
              </ColorButton>
            ))}
          </Buttons>
          <Swatch $color={confirmed.color}>
            <span>Last server-confirmed</span>
            <strong>{confirmed.color}</strong>
            <small>Version {confirmed.version}</small>
          </Swatch>
          <Controls>
            <label htmlFor="delay">
              Server response delay: {settings.responseDelayMs}ms
            </label>
            <input
              id="delay"
              max="4000"
              min="0"
              onChange={(event) => void changeDelay(Number(event.target.value))}
              step="500"
              type="range"
              value={settings.responseDelayMs}
            />
            <small>Client timeout: {clientTimeoutMs}ms</small>
          </Controls>
        </Panel>
        <Panel>
          <SectionLabel>Client diagnostic</SectionLabel>
          <Diagnostic>
            <dt>Requested color</dt>
            <dd>{operation?.color ?? '—'}</dd>
            <dt>Request status</dt>
            <dd data-status={status}>{status}</dd>
            <dt>Operation ID</dt>
            <dd>{operation?.requestId ?? '—'}</dd>
            <dt>Confirmed version</dt>
            <dd>{confirmed.version}</dd>
          </Diagnostic>
          <Actions>
            <Retry
              disabled={!operation || status === 'pending'}
              onClick={() => operation && void send(operation)}
            >
              Retry same operation
            </Retry>
            <small>
              A retry keeps its operation ID. A new color choice creates a new
              one.
            </small>
          </Actions>
        </Panel>
      </Grid>
      <Panel>
        <SectionLabel>Event log</SectionLabel>
        <Log>
          {events.length === 0 ? (
            <Empty>Waiting for the server.</Empty>
          ) : (
            events.map((event) => (
              <LogItem key={event.id}>
                <time>{event.time}</time>
                <Source>{event.source}</Source>
                <span>{event.message}</span>
              </LogItem>
            ))
          )}
        </Log>
      </Panel>
      <Footnote>
        State and processed operation IDs are in memory. Restarting the API
        clears both.
      </Footnote>
    </Shell>
  );
}

const Shell = styled.div`
  max-width: 70rem;
  margin: 0 auto;
  display: grid;
  gap: ${theme.space.xl};
`;
const Header = styled.header`
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: ${theme.space.md};
`;
const Eyebrow = styled.p`
  margin: 0 0 6px;
  color: ${theme.color.accent};
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
`;
const Title = styled.h1`
  margin: 0;
  font-size: clamp(2.2rem, 7vw, 5rem);
  line-height: 0.95;
  letter-spacing: -0.06em;
`;
const Intro = styled.p`
  max-width: 44rem;
  margin: 0;
  color: ${theme.color.textMuted};
  line-height: 1.5;
`;
const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: ${theme.space.xl};
  @media (max-width: 700px) {
    grid-template-columns: 1fr;
  }
`;
const Panel = styled.section`
  display: grid;
  gap: ${theme.space.md};
  padding: ${theme.space.xxl};
  border: 1px solid ${theme.color.border};
  border-radius: ${theme.radius};
  background: ${theme.color.surface};
`;
const SectionLabel = styled.h2`
  margin: 0;
  color: ${theme.color.textMuted};
  font-size: 0.75rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
`;
const Buttons = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: ${theme.space.sm};
`;
const ColorButton = styled.button<{ $color: Color }>`
  padding: 12px 4px;
  color: #fff;
  border: 0;
  border-radius: ${theme.radius};
  background: ${({ $color }) => $color};
  font: inherit;
  font-weight: 700;
  text-transform: capitalize;
  cursor: pointer;
  opacity: ${({ disabled }) => (disabled ? 0.45 : 1)};
`;
const Swatch = styled.div<{ $color: Color }>`
  display: grid;
  min-height: 13rem;
  align-content: end;
  gap: 4px;
  padding: ${theme.space.xl};
  color: #fff;
  border-radius: ${theme.radius};
  background: ${({ $color }) => $color};
  text-transform: capitalize;
  strong {
    font-size: 3.5rem;
    line-height: 1;
    letter-spacing: -0.05em;
  }
  span,
  small {
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
`;
const Controls = styled.div`
  display: grid;
  gap: 8px;
  color: ${theme.color.textMuted};
  font-size: 0.875rem;
  input {
    width: 100%;
    accent-color: ${theme.color.accent};
  }
`;
const Diagnostic = styled.dl`
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 12px;
  margin: 0;
  font-size: 0.875rem;
  dt {
    color: ${theme.color.textMuted};
  }
  dd {
    margin: 0;
    font-family: ui-monospace, monospace;
    text-transform: capitalize;
    &[data-status='unknown'] {
      color: #ffd166;
    }
    &[data-status='error'] {
      color: #ff6b6b;
    }
    &[data-status='confirmed'] {
      color: ${theme.color.accent};
    }
  }
`;
const Actions = styled.div`
  display: grid;
  gap: 8px;
  margin-top: auto;
  small {
    color: ${theme.color.textMuted};
    line-height: 1.4;
  }
`;
const Refresh = styled.button`
  padding: 10px 12px;
  color: ${theme.color.text};
  border: 1px solid ${theme.color.border};
  border-radius: ${theme.radius};
  background: transparent;
  font: inherit;
  cursor: pointer;
`;
const Retry = styled(Refresh)`
  width: fit-content;
`;
const Log = styled.ul`
  display: grid;
  gap: 10px;
  max-height: 18rem;
  margin: 0;
  padding: 0;
  overflow: auto;
  list-style: none;
`;
const LogItem = styled.li`
  display: grid;
  grid-template-columns: 5rem 4rem 1fr;
  gap: ${theme.space.sm};
  color: ${theme.color.textMuted};
  font-size: 0.8125rem;
  line-height: 1.4;
  time {
    color: ${theme.color.text};
    font-family: ui-monospace, monospace;
  }
`;
const Source = styled.span`
  color: ${theme.color.accent};
  font-weight: 700;
  text-transform: uppercase;
`;
const Empty = styled.li`
  color: ${theme.color.textMuted};
`;
const Footnote = styled.p`
  margin: 0;
  color: ${theme.color.textMuted};
  font-size: 0.75rem;
`;
