import {
  TextInput,
  Textarea,
  Select,
  Checkbox,
  Radio,
  Stack,
  Group,
  Rating,
  NumberInput,
  FileInput,
  Slider,
  Divider,
  Text,
  Title,
  Box,
  Chip,
  UnstyledButton,
} from '@mantine/core';
import { DateInput, TimeInput, DateTimePicker, MonthPickerInput } from '@mantine/dates';
import { evaluateFormula, numericValues } from '@/lib/formula';
import {
  BookOpenIcon,
  CalendarIcon,
  ClockIcon,
  CreditCardIcon,
  DollarSignIcon,
  GlobeIcon,
  ImageUpIcon,
  MailIcon,
  PhoneIcon,
  VideoIcon,
} from 'lucide-react';
import type { FormField, FieldSize, LabelPlacement } from '@/types';
import { acceptFor } from '@/lib/fieldPalette';
import {
  previewAmount,
  formatAmount,
  paymentFieldProblem,
  currencySymbol,
  toMajorUnits,
} from '@/lib/payment';
import { contrastOn } from '@/lib/formTheme';
import { SignaturePad } from '@/components/SignaturePad';
import { MatrixInput } from '@/components/MatrixInput';
import { LazyRankingInput } from '@/components/LazyRankingInput';
import { RepeaterInput } from '@/components/RepeaterInput';
import { BookingInput } from '@/components/booking/BookingInput';
import { countryOptions } from '@/lib/countries';
import { sanitizeRichText } from '@/lib/richText';
import richTextClasses from '@/components/RichTextBlock.module.css';
import { ChoiceCards } from '@/components/funnel/ChoiceCards';
import { ImageBlock } from '@/components/funnel/ImageBlock';
import { AnalyzingScreen } from '@/components/funnel/AnalyzingScreen';
import { CountdownTimer } from '@/components/funnel/CountdownTimer';

interface Props {
  field: FormField;
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  hideLabel?: boolean;
  onFileSelect?: (file: File | null) => void;
  labelPlacement?: LabelPlacement;
  labelColor?: string;
  inputBg?: string;
  inputBorder?: string;
  inputTextColor?: string;
  /** The form's accent, used to fill a checked box or radio. */
  accentColor?: string;
  /** What is wrong with the current answer, shown under the control. */
  error?: string;
  /**
   * Every answer on the form, so a payment field can show what a
   * 'field'-mode price currently works out to. Display only — the server
   * recomputes the real charge.
   */
  allValues?: Record<string, string>;
  /**
   * The form's other fields, for a calculated field to resolve its formula
   * against.
   *
   * `allValues` alone is not enough: a formula names the questions by their
   * labels, and only the field list knows which id carries which label — or
   * what a chosen option is worth.
   */
  siblingFields?: FormField[];
  onComplete?: () => void;
}

/**
 * What a calculated field currently works out to, formatted for display.
 *
 * An empty string on a formula that does not compile: the respondent cannot fix
 * the author's expression, and "unexpected symbol" sitting in a totals box
 * reads as something they broke.
 */
function calculatedValue(
  field: FormField,
  values: Record<string, string>,
  siblings: FormField[]
): string {
  if (!field.formula) return '';

  const optionValues: Record<string, Record<string, number>> = {};
  for (const sibling of siblings) {
    if (sibling.optionValues) optionValues[sibling.id] = sibling.optionValues;
  }

  const result = evaluateFormula(
    field.formula,
    numericValues(siblings, values, optionValues)
  );
  if (!result.ok) return '';

  const precision = field.formulaPrecision ?? (field.formulaFormat === 'currency' ? 2 : 0);
  const figure = result.value.toFixed(precision);
  return field.formulaFormat === 'currency'
    ? `${field.formulaCurrency ?? '₹'}${figure}`
    : figure;
}


const sizeWidth: Record<FieldSize, string> = {
  small: '35%',
  medium: '60%',
  large: '100%',
};

export function FieldControl({
  field,
  value,
  onChange,
  readOnly,
  hideLabel,
  onFileSelect,
  labelPlacement = 'top',
  labelColor,
  inputBg,
  inputBorder,
  inputTextColor,
  accentColor,
  error,
  allValues,
  siblingFields,
  onComplete,
}: Props) {
  const showLabel = !hideLabel && !field.hideLabel;
  const sideLabel = showLabel && labelPlacement !== 'top';

  const label = showLabel && !sideLabel ? (
    <>
      {field.label}
      {field.required && (
        <Text span c="red">
          {' '}
          *
        </Text>
      )}
    </>
  ) : undefined;

  const labelText = showLabel ? (
    <>
      {field.label}
      {field.required && (
        <Text span c="red">
          {' '}
          *
        </Text>
      )}
    </>
  ) : undefined;

  const inputStyle =
    inputBg || inputBorder || inputTextColor
      ? {
          backgroundColor: inputBg,
          borderColor: inputBorder,
          color: inputTextColor,
        }
      : undefined;

  const base = {
    label,
    description: showLabel && !sideLabel ? field.instructions : undefined,
    required: field.required,
    // The manual `*` above already marks required fields — this suppresses
    // Mantine's own asterisk so only one shows.
    withAsterisk: false,
    placeholder: field.placeholder,
    title: field.hoverText,
    readOnly,
    error,
    // A pixel override replaces the preset percentage outright; otherwise
    // the field falls back to its size preset as before.
    style: {
      maxWidth: field.customWidth ? `${field.customWidth}px` : sizeWidth[field.size ?? 'large'],
    },
    className: field.cssClass || undefined,
    styles:
      field.customHeight || labelColor || inputStyle
        ? {
            label: labelColor ? { color: labelColor } : undefined,
            input: { ...inputStyle, ...(field.customHeight ? { height: `${field.customHeight}px` } : undefined) },
          }
        : undefined,
  };

  // Radio.Group and Checkbox.Group are wrappers, not inputs: `readOnly`,
  // `placeholder` and the `input` style override are meant for a text field and
  // reach the option boxes through group context, where `readOnly` stops them
  // toggling at all. Only the labelling props belong here.
  const groupBase = {
    label: base.label,
    description: base.description,
    required: base.required,
    withAsterisk: false,
    error,
    style: base.style,
    className: base.className,
    styles: labelColor ? { label: { color: labelColor } } : undefined,
  };

  // An unchecked box on a dark themed card was drawn in Mantine's default light
  // palette; a checked one filled with the theme colour and drew the tick in a
  // fixed white that vanished on a light accent. Both follow the form's theme.
  const radioProps = {
    color: accentColor,
    styles: {
      label: labelColor ? { color: labelColor } : undefined,
      radio: inputBorder ? { borderColor: inputBorder } : undefined,
    },
  };

  const optionProps = {
    color: accentColor,
    iconColor: accentColor ? contrastOn(accentColor) : undefined,
    styles: {
      label: labelColor ? { color: labelColor } : undefined,
      // Only the border: an inline background would beat Mantine's checked-state
      // fill and leave a ticked box looking empty.
      input: inputBorder ? { borderColor: inputBorder } : undefined,
    },
  };

  // Sub-field captions ("First", "City") sit inside the themed card, so they
  // follow the label color instead of Mantine's fixed dimmed grey.
  const captionProps = labelColor
    ? { style: { color: labelColor, opacity: 0.65 } }
    : { c: 'dimmed' as const };

  const control = (node: React.ReactNode) => {
    if (!sideLabel) return node;
    return (
      <Group align="flex-start" wrap="nowrap" gap="sm">
        <Text
          size="sm"
          fw={500}
          style={{
            width: 140,
            flexShrink: 0,
            textAlign: labelPlacement === 'right' ? 'right' : 'left',
            order: labelPlacement === 'right' ? 2 : 0,
            color: labelColor,
          }}
        >
          {labelText}
        </Text>
        <div style={{ flex: 1, minWidth: 0 }}>{node}</div>
      </Group>
    );
  };

  const text = (extra?: Record<string, unknown>) => (
    <TextInput
      {...base}
      {...extra}
      maxLength={field.maxLength}
      value={value}
      onChange={(e) => !readOnly && onChange(e.target.value)}
    />
  );

  const number = (extra?: Record<string, unknown>) => (
    <NumberInput
      {...base}
      {...extra}
      min={field.min}
      max={field.max}
      value={value}
      onChange={(v) => !readOnly && onChange(String(v))}
    />
  );

  const noLabelTypes: FormField['type'][] = [
    'heading', 'description', 'richText', 'divider', 'spacer', 'pageBreak', 'image', 'loader', 'countdown',
    // Renders nothing; a label wrapper would leave a gap where it sits.
    'hidden',
  ];

  // Mantine paints `error` under the controls it owns. The cases below that
  // build their own markup — name, address, rating, slider, the chip group —
  // have nowhere for it to land, so the message is rendered here instead.
  const ownsErrorDisplay: FormField['type'][] = [
    'name', 'address', 'rating', 'slider', 'multipleChoice', 'chips', 'decisionBox', 'terms',
    'signature', 'matrix', 'ranking', 'numberRange', 'repeater',
    'nps', 'likert', 'dateRange', 'timeRange', 'booking',
  ];

  if (noLabelTypes.includes(field.type)) return renderControl();

  if ((field.type === 'radio' || field.type === 'checkbox') && field.choiceLayout === 'cards') {
    return (
      <div data-field-id={field.id} aria-invalid={error ? true : undefined}>
        <ChoiceCards
          field={field}
          value={value}
          onChange={onChange}
          multiple={field.type === 'checkbox'}
          readOnly={readOnly}
          label={showLabel ? field.label : undefined}
          labelColor={labelColor}
          accentColor={accentColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          inputTextColor={inputTextColor}
          error={error}
        />
      </div>
    );
  }

  return (
    <div data-field-id={field.id} aria-invalid={error ? true : undefined}>
      {control(renderControl())}
      {error && ownsErrorDisplay.includes(field.type) && (
        <Text size="xs" c="red" mt={4}>
          {error}
        </Text>
      )}
    </div>
  );

  function renderControl(): React.ReactNode {
  switch (field.type) {
    case 'name': {
      const nameLabel = label && (
        <Text size="sm" fw={500} mb={4} style={labelColor ? { color: labelColor } : undefined}>
          {label}
        </Text>
      );
      if (field.hideLastName) {
        return (
          <div style={base.style}>
            {nameLabel}
            <TextInput
              styles={base.styles}
              placeholder={field.placeholder || 'Your name'}
              value={value}
              readOnly={readOnly}
              title={field.hoverText}
              onChange={(e) => !readOnly && onChange(e.target.value)}
              required={field.required}
            />
          </div>
        );
      }
      const spaceAt = value.indexOf(' ');
      const first = spaceAt === -1 ? value : value.slice(0, spaceAt);
      const last = spaceAt === -1 ? '' : value.slice(spaceAt + 1);
      return (
        <div style={base.style}>
          {nameLabel}
          <Group grow gap="sm">
            <TextInput
              styles={base.styles}
              placeholder={field.placeholder || 'First name'}
              value={first}
              readOnly={readOnly}
              title={field.hoverText}
              onChange={(e) => !readOnly && onChange(`${e.target.value.replace(/\s+/g, '')} ${last}`.trim())}
              required={field.required}
            />
            <TextInput
              styles={base.styles}
              placeholder="Last name"
              value={last}
              readOnly={readOnly}
              onChange={(e) => !readOnly && onChange(`${first} ${e.target.value}`.trim())}
            />
          </Group>
        </div>
      );
    }

    case 'address': {
      const [street = '', city = '', postal = ''] = value.split('\n');
      const join = (s: string, c: string, p: string) => [s, c, p].join('\n');
      return (
        <div style={base.style}>
          {label && (
            <Text size="sm" fw={500} mb={4} style={labelColor ? { color: labelColor } : undefined}>
              {label}
            </Text>
          )}
          <Stack gap="sm">
            <div>
              <TextInput
                styles={base.styles}
                placeholder={field.placeholder || 'Street address'}
                value={street}
                readOnly={readOnly}
                onChange={(e) => !readOnly && onChange(join(e.target.value, city, postal))}
                required={field.required}
              />
              <Text size="xs" mt={4} {...captionProps}>
                Street address
              </Text>
            </div>
            <Group grow gap="sm">
              <div>
                <TextInput
                  styles={base.styles}
                  placeholder="City"
                  value={city}
                  readOnly={readOnly}
                  onChange={(e) => !readOnly && onChange(join(street, e.target.value, postal))}
                />
                <Text size="xs" mt={4} {...captionProps}>
                  City
                </Text>
              </div>
              <div>
                <TextInput
                  styles={base.styles}
                  placeholder="Postal code"
                  value={postal}
                  readOnly={readOnly}
                  onChange={(e) => !readOnly && onChange(join(street, city, e.target.value))}
                />
                <Text size="xs" mt={4} {...captionProps}>
                  Postal code
                </Text>
              </div>
            </Group>
          </Stack>
        </div>
      );
    }

    case 'email':
      return text({ type: readOnly ? 'text' : 'email', leftSection: <MailIcon size={16} /> });
    case 'phone':
      return text({ type: readOnly ? 'text' : 'tel', leftSection: <PhoneIcon size={16} /> });
    case 'website':
      return text({
        type: readOnly ? 'text' : 'url',
        leftSection: <GlobeIcon size={16} />,
        placeholder: field.placeholder || 'https://',
      });
    case 'textarea':
      return (
        <Textarea
          {...base}
          maxLength={field.maxLength}
          value={value}
          onChange={(e) => !readOnly && onChange(e.target.value)}
          autosize
          minRows={3}
        />
      );
    case 'regex':
      return text({ pattern: field.pattern, placeholder: field.placeholder || field.pattern });
    case 'number':
      return number({ placeholder: field.placeholder || '123' });
    case 'decimal':
      return number({ decimalScale: 2, placeholder: field.placeholder || '0.00' });
    case 'currency':
      return number({ decimalScale: 2, leftSection: <DollarSignIcon size={16} /> });
    case 'select':
      return (
        <Select
          {...base}
          placeholder={field.placeholder || 'Select...'}
          data={field.options ?? []}
          value={value || null}
          onChange={(v) => !readOnly && onChange(v ?? '')}
          // The dropdown renders in a portal, outside `.da-forms-light-surface`,
          // so a dark host theme leaks in: black panel, dark option text,
          // app-primary highlight. Mark it and let global.css repaint it from
          // the form's own colours, passed here as custom properties.
          comboboxProps={
            inputBg || inputTextColor || inputBorder || accentColor
              ? {
                  classNames: { dropdown: 'da-forms-select-dropdown' },
                  styles: {
                    dropdown: {
                      '--da-forms-select-bg': inputBg ?? '#fff',
                      '--da-forms-select-fg': inputTextColor ?? labelColor ?? '#1a1b1e',
                      '--da-forms-select-border': inputBorder ?? '#dee2e6',
                      '--da-forms-select-accent':
                        accentColor ?? 'var(--mantine-color-emerald-6)',
                      '--da-forms-select-hover': accentColor
                        ? `color-mix(in srgb, ${accentColor} 14%, transparent)`
                        : '#f1f3f5',
                    } as React.CSSProperties,
                  },
                }
              : undefined
          }
        />
      );
    case 'radio':
      return (
        <Radio.Group {...groupBase} value={value} onChange={readOnly ? () => {} : onChange}>
          <Stack gap="xs" mt="xs">
            {(field.options ?? []).map((opt) => (
              <Radio key={opt} value={opt} label={opt} {...radioProps} />
            ))}
          </Stack>
        </Radio.Group>
      );
    case 'checkbox': {
      const selected = value ? value.split(', ') : [];
      return (
        <Checkbox.Group
          {...groupBase}
          value={selected}
          onChange={(v) => !readOnly && onChange(v.join(', '))}
        >
          <Stack gap="xs" mt="xs">
            {(field.options ?? []).map((opt) => (
              <Checkbox key={opt} value={opt} label={opt} {...optionProps} />
            ))}
          </Stack>
        </Checkbox.Group>
      );
    }
    case 'multipleChoice': {
      const selected = value ? value.split(', ') : [];
      return (
        <div style={base.style}>
          {label && (
            <Text size="sm" fw={500} mb={4} style={labelColor ? { color: labelColor } : undefined}>
              {label}
            </Text>
          )}
          <Chip.Group
            multiple
            value={selected}
            onChange={(v) => !readOnly && onChange(v.join(', '))}
          >
            <Group gap="xs">
              {/* Coloured from the form's palette, like every other control
                  here. Mantine's default chip is the builder's grey, which on a
                  form with its own colours is the one element still following
                  the app's dark mode. */}
              {(field.options ?? []).map((opt) => (
                <Chip
                  key={opt}
                  value={opt}
                  readOnly={readOnly}
                  color={accentColor}
                  styles={
                    accentColor
                      ? {
                          // The checked pill fills with the accent, so its label
                          // has to be whatever reads on that fill rather than
                          // the form's own text colour.
                          label: {
                            color: selected.includes(opt) ? contrastOn(accentColor) : labelColor,
                            borderColor: accentColor,
                          },
                          iconWrapper: { color: contrastOn(accentColor) },
                        }
                      : undefined
                  }
                >
                  {opt}
                </Chip>
              ))}
            </Group>
          </Chip.Group>
        </div>
      );
    }
    case 'likert': {
      // A single-select scale. Built from plain buttons with explicit theme
      // colours rather than Mantine's Chip, whose default surface renders dark
      // on a themed card.
      const opts = field.options ?? [];
      const fill = accentColor ?? 'var(--mantine-color-emerald-6)';
      const rest = inputBg ?? 'transparent';
      const restBorder = inputBorder ?? 'var(--mantine-color-gray-4)';
      const restText = inputTextColor ?? labelColor ?? 'inherit';
      return (
        <div style={base.style}>
          {label && (
            <Text size="sm" fw={500} mb={6} style={labelColor ? { color: labelColor } : undefined}>
              {label}
            </Text>
          )}
          <Group gap={8} wrap="wrap">
            {opts.map((opt) => {
              const on = value === opt;
              return (
                <UnstyledButton
                  key={opt}
                  onClick={() => !readOnly && onChange(on ? '' : opt)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 999,
                    fontSize: 13,
                    fontWeight: 500,
                    lineHeight: 1.4,
                    border: `1px solid ${on ? fill : restBorder}`,
                    background: on ? fill : rest,
                    color: on ? contrastOn(accentColor ?? '#059669') : restText,
                    cursor: readOnly ? 'default' : 'pointer',
                  }}
                >
                  {opt}
                </UnstyledButton>
              );
            })}
          </Group>
        </div>
      );
    }
    case 'chips': {
      const multiple = field.allowMultiple ?? false;
      const selected = multiple ? (value ? value.split(', ') : []) : value;
      const isOn = (opt: string) =>
        multiple ? (selected as string[]).includes(opt) : selected === opt;

      const fill = accentColor ?? '#228be6';
      const restBg = inputBg ?? 'transparent';
      const restBorder = inputBorder ?? 'var(--mantine-color-gray-4)';
      const restText = labelColor ?? 'var(--mantine-color-gray-8)';
      const chipStyles = (opt: string) => ({
        root: { '--chip-bg': fill, '--chip-hover': fill } as React.CSSProperties,
        label: {
          backgroundColor: isOn(opt) ? fill : restBg,
          borderColor: isOn(opt) ? fill : restBorder,
          color: isOn(opt) ? contrastOn(fill) : restText,
        },
        iconWrapper: { color: contrastOn(fill) },
      });

      return (
        <div style={base.style}>
          {label && (
            <Text size="sm" fw={500} mb={4} style={labelColor ? { color: labelColor } : undefined}>
              {label}
            </Text>
          )}
          <Chip.Group
            multiple={multiple}
            value={selected}
            onChange={(v) => {
              if (readOnly) return;
              onChange(Array.isArray(v) ? v.join(', ') : v ?? '');
            }}
          >
            <Group gap="xs">
              {(field.options ?? []).map((opt) => (
                <Chip
                  key={opt}
                  value={opt}
                  readOnly={readOnly}
                  color={fill}
                  variant={isOn(opt) ? 'filled' : 'outline'}
                  styles={chipStyles(opt)}
                >
                  {opt}
                </Chip>
              ))}
            </Group>
          </Chip.Group>
        </div>
      );
    }

    case 'date':
      return (
        <DateInput
          {...base}
          leftSection={<CalendarIcon size={16} />}
          valueFormat="DD/MM/YYYY"
          value={value || null}
          onChange={(v) => !readOnly && onChange(v ?? '')}
        />
      );
    case 'time':
      return (
        <TimeInput
          {...base}
          leftSection={<ClockIcon size={16} />}
          value={value}
          onChange={(e) => !readOnly && onChange(e.currentTarget.value)}
        />
      );
    case 'datetime':
      return (
        <DateTimePicker
          {...base}
          leftSection={<CalendarIcon size={16} />}
          valueFormat="DD/MM/YYYY HH:mm"
          value={value || null}
          onChange={(v) => !readOnly && onChange(v ?? '')}
        />
      );
    case 'monthYear':
      return (
        <MonthPickerInput
          {...base}
          leftSection={<CalendarIcon size={16} />}
          valueFormat="MM/YYYY"
          value={value || null}
          onChange={(v) => !readOnly && onChange(v ?? '')}
        />
      );
    case 'dateRange': {
      // Stored "start to end" so the pair stays one answer and one export column.
      const [start = '', end = ''] = value.split(' to ');
      const push = (s: string, e: string) =>
        !readOnly && onChange(s || e ? `${s} to ${e}` : '');
      return (
        <div style={base.style}>
          {label && (
            <Text size="sm" fw={500} mb={4} style={labelColor ? { color: labelColor } : undefined}>
              {label}
            </Text>
          )}
          <Group grow gap="sm" align="flex-start">
            <DateInput
              styles={base.styles}
              leftSection={<CalendarIcon size={16} />}
              valueFormat="DD/MM/YYYY"
              placeholder="Start"
              value={start || null}
              readOnly={readOnly}
              error={Boolean(error)}
              onChange={(v) => push(v ?? '', end)}
            />
            <DateInput
              styles={base.styles}
              leftSection={<CalendarIcon size={16} />}
              valueFormat="DD/MM/YYYY"
              placeholder="End"
              value={end || null}
              readOnly={readOnly}
              error={Boolean(error)}
              onChange={(v) => push(start, v ?? '')}
            />
          </Group>
        </div>
      );
    }
    case 'timeRange': {
      const [start = '', end = ''] = value.split(' to ');
      const push = (s: string, e: string) =>
        !readOnly && onChange(s || e ? `${s} to ${e}` : '');
      return (
        <div style={base.style}>
          {label && (
            <Text size="sm" fw={500} mb={4} style={labelColor ? { color: labelColor } : undefined}>
              {label}
            </Text>
          )}
          <Group grow gap="sm" align="flex-start">
            <TimeInput
              styles={base.styles}
              leftSection={<ClockIcon size={16} />}
              value={start}
              readOnly={readOnly}
              error={Boolean(error)}
              onChange={(e) => push(e.currentTarget.value, end)}
            />
            <TimeInput
              styles={base.styles}
              leftSection={<ClockIcon size={16} />}
              value={end}
              readOnly={readOnly}
              error={Boolean(error)}
              onChange={(e) => push(start, e.currentTarget.value)}
            />
          </Group>
        </div>
      );
    }
    case 'file':
    case 'imageUpload':
    case 'mediaUpload': {
      const leftSection =
        field.type === 'imageUpload' ? (
          <ImageUpIcon size={16} />
        ) : field.type === 'mediaUpload' ? (
          <VideoIcon size={16} />
        ) : undefined;
      const placeholder =
        field.placeholder ||
        (field.type === 'imageUpload'
          ? 'Choose image'
          : field.type === 'mediaUpload'
            ? 'Choose audio or video'
            : 'Choose file');
      const description = value ? value.split('/').pop() : base.description;
      const accept = acceptFor(field.type);
      return (
        <FileInput
          label={base.label}
          description={description}
          required={base.required}
          title={base.title}
          style={base.style}
          styles={base.styles}
          readOnly={readOnly}
          leftSection={leftSection}
          placeholder={placeholder}
          accept={accept}
          onChange={(file) => {
            if (readOnly) return;
            // Uploaded at submit time, not here — just track the pick and show its
            // name so the field looks filled in while the respondent keeps going.
            onFileSelect?.(file);
            onChange(file?.name ?? '');
          }}
        />
      );
    }
    case 'rating':
      return (
        <div>
          {label && (
            <Text size="sm" fw={500} mb={4} style={labelColor ? { color: labelColor } : undefined}>
              {label}
            </Text>
          )}
          {/* The form's own accent, not the app's. Left to Mantine this takes
              the builder's theme — filled stars in the app accent, and empty
              ones colored from the app's color scheme (near-black in dark
              mode) against a light form card. `color` fixes the filled ones;
              the empty stars are an SVG `fill`/`stroke` and can't be reached
              through `styles` without also hitting the filled ones, so their
              rule lives in global.css keyed off `.da-forms-rating-empty`. */}
          <Rating
            className={labelColor || inputBorder ? 'da-forms-rating-empty' : undefined}
            style={
              labelColor || inputBorder
                ? ({
                    '--da-forms-rating-empty': `color-mix(in srgb, ${
                      labelColor ?? inputBorder
                    } 32%, transparent)`,
                  } as React.CSSProperties)
                : undefined
            }
            count={field.maxRating ?? 5}
            value={Number(value) || 0}
            readOnly={readOnly}
            onChange={(v) => !readOnly && onChange(String(v))}
            color={accentColor}
          />
        </div>
      );
    case 'slider':
      return (
        <div style={base.style}>
          {label && (
            <Text size="sm" fw={500} mb={4} style={labelColor ? { color: labelColor } : undefined}>
              {label}
            </Text>
          )}
          {/* Same reason as the rating and the chips: the form's accent, not
              the builder's. */}
          <Slider
            min={field.min ?? 0}
            max={field.max ?? 100}
            step={field.step ?? 1}
            value={Number(value) || field.min || 0}
            onChange={(v) => !readOnly && onChange(String(v))}
            color={accentColor}
          />
        </div>
      );
    case 'nps': {
      const lo = field.min ?? 0;
      const hi = field.max ?? 10;
      const scale = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
      const selected = value === '' ? null : Number(value);
      return (
        <div style={base.style}>
          {label && (
            <Text size="sm" fw={500} mb={6} style={labelColor ? { color: labelColor } : undefined}>
              {label}
            </Text>
          )}
          <Group gap={6} wrap="wrap">
            {scale.map((n) => (
              <UnstyledButton
                key={n}
                onClick={() => !readOnly && onChange(String(n))}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 8,
                  border: `1px solid ${inputBorder ?? 'var(--mantine-color-gray-4)'}`,
                  background: selected === n ? (accentColor ?? 'var(--mantine-color-emerald-6)') : (inputBg ?? 'transparent'),
                  color: selected === n ? contrastOn(accentColor ?? '#059669') : (inputTextColor ?? labelColor ?? 'inherit'),
                  fontSize: 13,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: readOnly ? 'default' : 'pointer',
                }}
              >
                {n}
              </UnstyledButton>
            ))}
          </Group>
          <Group justify="space-between" mt={4}>
            <Text size="xs" {...captionProps}>Not likely</Text>
            <Text size="xs" {...captionProps}>Very likely</Text>
          </Group>
        </div>
      );
    }
    case 'terms':
      return (
        <Stack gap="xs">
          <Box
            p="xs"
            style={{
              border: '1px solid var(--mantine-color-gray-3)',
              borderRadius: 'var(--mantine-radius-sm)',
              maxHeight: 140,
              overflow: 'auto',
            }}
          >
            <Text size="xs" c="dimmed">
              {field.content || 'Terms and conditions text'}
            </Text>
          </Box>
          <Checkbox
            label={field.label || 'I accept the terms and conditions'}
            required={field.required}
            checked={value === 'true'}
            {...optionProps}
            onChange={(e) => !readOnly && onChange(String(e.target.checked))}
          />
        </Stack>
      );
    case 'decisionBox':
      return (
        <Checkbox
          label={field.content || field.label}
          required={field.required}
          checked={value === 'true'}
          {...optionProps}
          onChange={(e) => !readOnly && onChange(String(e.target.checked))}
        />
      );
    case 'yesNo':
      return (
        <Radio.Group {...groupBase} value={value} onChange={readOnly ? () => {} : onChange}>
          <Group gap="lg" mt="xs">
            <Radio value="yes" label="Yes" {...radioProps} />
            <Radio value="no" label="No" {...radioProps} />
          </Group>
        </Radio.Group>
      );
    case 'payment': {
      const pay = field.pay;
      const currency = pay?.currency ?? 'INR';
      const amount = previewAmount(pay, allValues ?? {}, field.id);
      const problem = paymentFieldProblem(field);
      const modifiable = pay?.mode === 'modifiable';

      return (
        <Stack gap="xs">
          {/* Pay-what-you-want: the respondent names the figure, so this mode
              alone renders a real input rather than a summary. */}
          {modifiable && (
            <NumberInput
              {...base}
              label={label}
              prefix={currencySymbol(currency)}
              min={toMajorUnits(pay?.minAmount ?? 100)}
              max={pay?.maxAmount ? toMajorUnits(pay.maxAmount) : undefined}
              decimalScale={2}
              description={
                pay?.maxAmount
                  ? `Between ${formatAmount(pay.minAmount ?? 100, currency)} and ${formatAmount(pay.maxAmount, currency)}`
                  : `Minimum ${formatAmount(pay?.minAmount ?? 100, currency)}`
              }
              value={value === '' ? '' : Number(value)}
              onChange={(v) => !readOnly && onChange(v === '' ? '' : String(v))}
            />
          )}

          <Box
            p="sm"
            style={{
              border: `1px solid ${inputBorder ?? 'var(--mantine-color-gray-3)'}`,
              borderRadius: 'var(--mantine-radius-sm)',
              backgroundColor: inputBg,
            }}
          >
            <Group justify="space-between" wrap="nowrap">
              <Group gap="xs" wrap="nowrap">
                <CreditCardIcon size={20} color={accentColor} />
                <Box>
                  <Text size="sm" fw={500} c={inputTextColor}>
                    {pay?.description || field.label || 'Payment'}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {/* Before the driving answer exists there is genuinely no
                        figure to show yet. */}
                    {amount === null
                      ? 'Amount depends on your answers'
                      : 'Secure online payment'}
                  </Text>
                </Box>
              </Group>
              {amount !== null && (
                <Text size="lg" fw={700} c={inputTextColor}>
                  {formatAmount(amount, currency)}
                </Text>
              )}
            </Group>
          </Box>

          {/* Only the author sees this — a respondent's copy of the form has
              already been validated at publish time. */}
          {readOnly && problem && (
            <Text size="xs" c="orange">
              {problem}
            </Text>
          )}
          {!readOnly && (
            <Text size="xs" c="dimmed">
              You'll be asked to pay after pressing submit.
            </Text>
          )}
          {error && (
            <Text size="xs" c="red">
              {error}
            </Text>
          )}
        </Stack>
      );
    }
    case 'country':
      return (
        <Select
          {...base}
          placeholder={field.placeholder || 'Select a country'}
          data={countryOptions}
          value={value || null}
          onChange={(v) => !readOnly && onChange(v ?? '')}
          searchable
          // 250 entries is a scroll, not a list — typing is how anyone past
          // the letter C actually finds their country.
          nothingFoundMessage="No country matches that"
        />
      );

    case 'ranking':
      return (
        <div style={base.style}>
          {label && (
            <Text size="sm" fw={500} mb={6} style={labelColor ? { color: labelColor } : undefined}>
              {label}
            </Text>
          )}
          <LazyRankingInput
            options={field.options ?? []}
            value={value}
            onChange={onChange}
            readOnly={readOnly}
            inputBg={inputBg}
            inputBorder={inputBorder}
            textColor={labelColor}
          />
        </div>
      );

    case 'numberRange': {
      // Stored as "from - to" so the pair stays one answer and one column in
      // an export, rather than two fields that can drift apart.
      const [from = '', to = ''] = value.split(' - ');
      const push = (nextFrom: string, nextTo: string) =>
        !readOnly && onChange(nextFrom || nextTo ? `${nextFrom} - ${nextTo}` : '');
      return (
        <div style={base.style}>
          {label && (
            <Text size="sm" fw={500} mb={4} style={labelColor ? { color: labelColor } : undefined}>
              {label}
            </Text>
          )}
          <Group grow gap="sm" align="flex-start">
            <NumberInput
              styles={base.styles}
              placeholder="From"
              min={field.min}
              max={field.max}
              value={from}
              readOnly={readOnly}
              error={Boolean(error)}
              onChange={(v) => push(String(v ?? ''), to)}
            />
            <NumberInput
              styles={base.styles}
              placeholder="To"
              min={field.min}
              max={field.max}
              value={to}
              readOnly={readOnly}
              error={Boolean(error)}
              onChange={(v) => push(from, String(v ?? ''))}
            />
          </Group>
        </div>
      );
    }

    // Author-written markup, sanitized before it reaches the browser. The
    // class carries the spacing: the CSS reset leaves paragraphs and lists with
    // no margins, so without it the whole block runs together as one line.
    case 'richText':
      return (
        <div
          className={`${richTextClasses.richText} ${field.cssClass ?? ''}`.trim()}
          style={{ color: labelColor }}
          dangerouslySetInnerHTML={{ __html: sanitizeRichText(field.content ?? '') }}
        />
      );

    case 'signature':
      return (
        <div style={base.style}>
          {label && (
            <Text size="sm" fw={500} mb={4} style={labelColor ? { color: labelColor } : undefined}>
              {label}
            </Text>
          )}
          <SignaturePad
            value={value}
            onChange={(v) => !readOnly && onChange(v)}
            readOnly={readOnly}
            inputBg={inputBg}
            inputBorder={inputBorder}
            penColor={inputTextColor}
            error={Boolean(error)}
          />
        </div>
      );

    case 'booking':
      return (
        <div style={base.style}>
          {label && (
            <Text size="sm" fw={500} mb={field.instructions ? 2 : 6} style={labelColor ? { color: labelColor } : undefined}>
              {label}
            </Text>
          )}
          {label && field.instructions && (
            <Text size="xs" c="dimmed" mb={8}>
              {field.instructions}
            </Text>
          )}
          <BookingInput
            field={field}
            value={value}
            onChange={onChange}
            readOnly={readOnly}
            invalid={Boolean(error)}
            accentColor={accentColor}
            textColor={inputTextColor ?? labelColor}
            borderColor={inputBorder}
            surfaceColor={inputBg}
          />
        </div>
      );

    case 'matrix':
      return (
        <div style={base.style}>
          {label && (
            <Text size="sm" fw={500} mb={8} style={labelColor ? { color: labelColor } : undefined}>
              {label}
            </Text>
          )}
          <MatrixInput
            rows={field.rows ?? []}
            options={field.options ?? []}
            value={value}
            onChange={onChange}
            readOnly={readOnly}
            labelColor={labelColor}
            inputBorder={inputBorder}
            accentColor={accentColor}
          />
        </div>
      );

    case 'repeater':
      return (
        <div style={base.style}>
          {label && (
            <Text size="sm" fw={500} mb={6} style={labelColor ? { color: labelColor } : undefined}>
              {label}
            </Text>
          )}
          <RepeaterInput
            field={field}
            value={value}
            onChange={onChange}
            readOnly={readOnly}
            showErrors={Boolean(error)}
            labelPlacement={labelPlacement}
            labelColor={labelColor}
            inputBg={inputBg}
            inputBorder={inputBorder}
            inputTextColor={inputTextColor}
            accentColor={accentColor}
          />
        </div>
      );

    // Collected, never shown: its value comes from a URL parameter, resolved by
    // the renderer before this ever paints.
    case 'hidden':
      return null;

    case 'uniqueId':
    case 'randomId':
      return <TextInput {...base} readOnly value={value || (field.type === 'uniqueId' ? '1' : 'ZF1')} />;
 
    case 'calculated': {
      const result = calculatedValue(field, allValues ?? {}, siblingFields ?? []);
      return (
        <TextInput
          {...base}
          readOnly
          value={result}
          // Not disabled: a disabled input is skipped by screen readers and
          // cannot be selected, and a total is something people copy.
          styles={{ input: { fontVariantNumeric: 'tabular-nums', fontWeight: 600 } }}
        />
      );
    }
    case 'heading':
      return <Title order={4}>{field.content || field.label}</Title>;
    case 'description':
      return (
        <Text size="sm" c="dimmed">
          {field.content || field.label}
        </Text>
      );
    case 'image':
      return <ImageBlock field={field} />;
    case 'loader':
      return (
        <AnalyzingScreen field={field} accentColor={accentColor} textColor={labelColor} onComplete={onComplete} />
      );
    case 'countdown':
      return <CountdownTimer field={field} accentColor={accentColor} />;
    case 'divider':
      return <Divider my="xs" />;
    case 'spacer':
      return <Box h={32} />;
    case 'pageBreak':
      return (
        <Group gap="xs" my="xs" c="dimmed">
          <Divider style={{ flex: 1 }} labelPosition="center" label={
            <Group gap={6}>
              <BookOpenIcon size={14} />
              <Text size="xs">{field.label || 'Page break'}</Text>
            </Group>
          } />
        </Group>
      );
    default:
      return text();
  }
  }
}
