import { useEffect, useState } from 'react';
import {
  Modal,
  Box,
  Group,
  Stack,
  Text,
  TextInput,
  PasswordInput,
  Button,
  Badge,
  Center,
  Skeleton,
  ActionIcon,
} from '@mantine/core';
import {
  CircleCheckIcon,
  CircleDashedIcon,
  CircleXIcon,
  InfoIcon,
  Link2Icon,
  UnplugIcon,
  WebhookIcon,
  XIcon,
} from 'lucide-react';
import type { WebhookSettings } from '@/types';
import { getWebhookApp } from '@/lib/api';

import classes from '../builder/PaymentsModal.module.css';
import wc from './WebhookConnectDialog.module.css';

interface Props {
  opened: boolean;
  workspaceId: string;
  formName: string;
  webhook: WebhookSettings;
  onChange: (patch: Partial<WebhookSettings>) => void;
  onClose: () => void;
  onOpenIntegrations: () => void;
}

const SAMPLE_PAYLOAD = `{
  "formId": "…",
  "submissionId": "…",
  "submittedAt": "2026-09-12T10:15:00.000Z",
  "data": { "Name": "Ada Lovelace", "Email": "ada@example.com" }
}`;

export function WebhookConnectDialog({
  opened,
  workspaceId,
  formName,
  webhook,
  onChange,
  onClose,
  onOpenIntegrations,
}: Props) {
  const [url, setUrl] = useState('');
  const [secret, setSecret] = useState('');

  const [appEnabled, setAppEnabled] = useState<boolean | null>(null);

  useEffect(() => {
    if (opened) {
      setUrl(webhook.url ?? '');
      setSecret('');
      setAppEnabled(null);
      getWebhookApp(workspaceId)
        .then((res) => setAppEnabled(res.enabled))
        .catch(() => setAppEnabled(false));
    }
  }, [opened, webhook.url, workspaceId]);

  const dirty = url !== (webhook.url ?? '') || secret.trim() !== '';

  function save(enable: boolean) {
    onChange({
      enabled: enable,
      url,
      ...(secret.trim() ? { secret: secret.trim() } : {}),
    });
    setSecret('');
  }

  const checklist: { label: string; done: boolean }[] = [
    { label: 'URL saved', done: Boolean(webhook.url) },
    { label: 'Turned on', done: Boolean(webhook.enabled) },
  ];

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      fullScreen
      withCloseButton={false}
      padding={0}
      transitionProps={{ transition: 'fade', duration: 150 }}
      styles={{
        body: { height: '100%', padding: 0 },
        content: { display: 'flex', flexDirection: 'column' },
      }}
    >
      {!opened ? (
        <Center h="100%">
          <Skeleton height={200} width={320} radius="md" />
        </Center>
      ) : (
        <Group h="100%" gap={0} align="stretch" wrap="nowrap" className={`${classes.shell} ${classes.formFirst}`}>
          <Box className={classes.panel}>
            <Group px={20} wrap="nowrap" className={classes.panelHeader} align="center">
              <WebhookIcon size={26} />
              <Text fw={600}>Webhook</Text>
            </Group>

            <Box className={classes.panelBody}>
              <Group justify="space-between" mb="md">
                <Text size="xs" fw={600} c="dimmed" tt="uppercase">
                  automation app
                </Text>
                {webhook.enabled ? (
                  <Badge color="green" variant="light" radius="sm">
                    Connected
                  </Badge>
                ) : webhook.url ? (
                  <Badge color="gray" variant="light" radius="sm">
                    Saved, off
                  </Badge>
                ) : (
                  <Badge color="gray" variant="outline" radius="sm">
                    Not connected
                  </Badge>
                )}
              </Group>

              <Stack gap="sm">
                {checklist.map((c) => (
                  <Group key={c.label} gap="sm" wrap="nowrap">
                    {c.done ? (
                      <CircleCheckIcon size={16} className={wc.check} data-done />
                    ) : (
                      <CircleDashedIcon size={16} className={wc.check} />
                    )}
                    <Text size="sm" c={c.done ? undefined : 'dimmed'}>
                      {c.label}
                    </Text>
                  </Group>
                ))}
              </Stack>

              {webhook.lastAttemptAt && (
                <Group gap={6} wrap="nowrap" mt="md">
                  {webhook.lastStatus === 'ok' ? (
                    <CircleCheckIcon size={14} className={wc.check} data-done />
                  ) : (
                    <CircleXIcon size={14} color="var(--mantine-color-red-6)" />
                  )}
                  <Text size="xs" c="dimmed">
                    Last delivery {webhook.lastStatus === 'ok' ? 'succeeded' : 'failed'} ·{' '}
                    {new Date(webhook.lastAttemptAt).toLocaleString()}
                  </Text>
                </Group>
              )}
            </Box>

            <Group px={20} py="md" className={classes.actionBar} justify="space-between">
              <span />
              <Button variant="default" size="compact-sm" onClick={onClose}>
                Close
              </Button>
            </Group>
          </Box>

          <Box className={classes.pane}>
            <Group px={28} className={classes.paneHeader} align="center" justify="space-between">
              <Text fw={600}>Connect webhook — {formName}</Text>
              <ActionIcon variant="subtle" color="gray" size="lg" onClick={onClose} aria-label="Close">
                <XIcon size={18} />
              </ActionIcon>
            </Group>

            <Box className={classes.paneBody}>
              <Box className={classes.paneInner}>
                <Stack gap="md" maw={560}>
                  <Text size="sm" c="dimmed">
                    Sends one POST per submission on this form. Point it at a Zapier or Make
                    webhook trigger to reach Slack, Sheets, Airtable or a CRM, or at your own
                    server.
                  </Text>

                  {appEnabled === false && (
                    <div className={wc.notice}>
                      <span className={wc.noticeIcon}>
                        <UnplugIcon size={16} />
                      </span>
                      <div className={wc.noticeBody}>
                        <span className={wc.noticeTitle}>Webhooks are off for this workspace</span>
                        <span className={wc.noticeText}>
                          Turn on Webhook in Quantalog Apps first. A URL and secret saved here won&apos;t
                          deliver anything until it is on.
                        </span>
                        <Button variant="default" size="compact-sm" onClick={onOpenIntegrations} className={wc.noticeAction}>
                          Open Apps
                        </Button>
                      </div>
                    </div>
                  )}

                  <div className={wc.status} data-state={webhook.enabled ? 'live' : webhook.url ? 'saved' : 'off'}>
                    <span className={wc.statusDot} />
                    {webhook.enabled
                      ? 'Live — every submission on this form is sent'
                      : webhook.url
                        ? 'Saved but off — nothing sent yet'
                        : 'Not connected — nothing sent yet'}
                  </div>

                  <Stack gap="sm">
                    <TextInput
                      label="Webhook URL"
                      placeholder="https://hooks.zapier.com/hooks/catch/…"
                      value={url}
                      onChange={(e) => setUrl(e.currentTarget.value)}
                      disabled={appEnabled === false}
                      classNames={{ input: wc.input }}
                    />
                    <PasswordInput
                      label="Signing secret"
                      description={
                        webhook.hasSecret
                          ? 'Saved. Leave blank to keep it, or enter a new one to replace it.'
                          : 'Optional — signs the X-Da-Forms-Signature header so your endpoint can verify a delivery.'
                      }
                      placeholder={webhook.hasSecret ? '••••••••' : 'A random string only you and the receiver know'}
                      value={secret}
                      onChange={(e) => setSecret(e.currentTarget.value)}
                      disabled={appEnabled === false}
                      classNames={{ input: wc.input }}
                    />
                  </Stack>

                  <Group justify="flex-end" gap="sm" mt="xs">
                    {webhook.url && !webhook.enabled && (
                      <Button
                        variant="default"
                        onClick={() => save(false)}
                        disabled={(!dirty && !url) || appEnabled === false}
                      >
                        Save
                      </Button>
                    )}
                    <Button
                      leftSection={<Link2Icon size={16} />}
                      onClick={() => save(true)}
                      disabled={!url.trim() || appEnabled === false}
                    >
                      {webhook.enabled ? 'Save changes' : 'Connect'}
                    </Button>
                  </Group>

                  <div className={wc.sample}>
                    <div className={wc.sampleHead}>Sample payload</div>
                    <pre className={wc.sampleCode}>{SAMPLE_PAYLOAD}</pre>
                  </div>

                  <div className={wc.note}>
                    <InfoIcon size={14} className={wc.noteIcon} />
                    <span>
                      Delivery is fire-and-forget. It never blocks a respondent&apos;s submit, and there is no
                      retry queue behind it. The status above shows only the most recent attempt.
                    </span>
                  </div>
                </Stack>
              </Box>
            </Box>
          </Box>
        </Group>
      )}
    </Modal>
  );
}
