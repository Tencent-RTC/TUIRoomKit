import { t } from '../../base';
import { RoomWidget } from '../../base';
import type { UIConfig } from '../../base';
import { RoomScene } from '../types';
import type { Credentials } from '../types';

function throwInvalidParameter(api: string, reason: string, solution: string, field?: string): never {
  throw new TypeError(`[RoomKit.${api}]${field ? ` ${field}:` : ''} ${reason} ${solution}`);
}

/** Describe types rather than values so credentials never appear in error messages. */
interface ParameterExpectation {
  api: string;
  field: string;
  expected: string;
  actual: unknown;
  expectedType?: string;
}

function assertParameter(
  condition: unknown,
  { api, field, expected, actual, expectedType }: ParameterExpectation,
): asserts condition {
  if (condition) {
    return;
  }
  const actualType = actual === null ? 'null' : Array.isArray(actual) ? 'array' : typeof actual;
  let reason = t('RoomKitDeveloper.InvalidValue', { field, expected });
  if (actual === undefined) {
    reason = t('RoomKitDeveloper.MissingParameter', { field });
  } else if (expectedType && actualType !== expectedType) {
    reason = t('RoomKitDeveloper.InvalidType', { field, expectedType, actualType });
  } else if (typeof actual === 'string' && !actual.trim()) {
    reason = t('RoomKitDeveloper.EmptyString', { field });
  }
  throwInvalidParameter(api, reason, t('RoomKitDeveloper.SetParameter', { field, expected }), field);
}

const isNonEmptyString = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const isObject = (value: unknown): value is Record<string, unknown> => Object.prototype.toString.call(value) === '[object Object]';
const isPositiveNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0;

/** Top-level option names are reported bare; nested ones keep their parent path. */
function getFieldPath(parent: string, name: string): string {
  return parent === 'options' || parent === 'credentials' ? name : `${parent}.${name}`;
}

function assertObjectFields(value: unknown, api: string, field: string, keys: readonly string[]): asserts value is Record<string, unknown> {
  assertParameter(isObject(value), {
    api,
    field,
    expected: t('RoomKitDeveloper.Object'),
    actual: value,
    expectedType: 'object',
  });
  Reflect.ownKeys(value).forEach((key) => {
    const name = getFieldPath(field, String(key));
    if (typeof key !== 'string' || !keys.includes(key)) {
      throwInvalidParameter(
        api,
        t('RoomKitDeveloper.UnknownParameter', { name }),
        t('RoomKitDeveloper.RemoveParameter', { name, keys: keys.join(', ') }),
        name,
      );
    }
  });
}

type FieldValidator = (value: unknown, api: string, field: string) => void;
type FieldTable = Record<string, FieldValidator>;

/** `expectedKey` names the `RoomKitDeveloper.*` entry describing the accepted value. */
function createFieldValidator(expectedKey: string, accepts: (value: unknown) => boolean, expectedType?: string): FieldValidator {
  return (value, api, field) => assertParameter(accepts(value), {
    api, field, actual: value, expected: t(`RoomKitDeveloper.${expectedKey}`), expectedType,
  });
}

function optional(validate: FieldValidator): FieldValidator {
  return (value, api, field) => {
    if (value !== undefined) {
      validate(value, api, field);
    }
  };
}

function validateFields(value: unknown, fields: FieldTable, api: string, path: string): void {
  assertObjectFields(value, api, path, Object.keys(fields));
  for (const [name, validate] of Object.entries(fields)) {
    validate(value[name], api, getFieldPath(path, name));
  }
}

const stringField = createFieldValidator('String', value => typeof value === 'string', 'string');
const booleanField = createFieldValidator('Boolean', value => typeof value === 'boolean', 'boolean');
const nonEmptyStringField = createFieldValidator('NonEmptyString', isNonEmptyString, 'string');
const positiveIntegerField = createFieldValidator('PositiveInteger', value => typeof value === 'number' && Number.isSafeInteger(value) && value > 0, 'number');
const roomIdField = createFieldValidator('RoomId', value => isNonEmptyString(value) && /^[a-zA-Z0-9 !#$%&()+\-:;<=>?@[\]^_{|}~,.]{1,64}$/.test(value), 'string');
const passwordField = createFieldValidator('Password', value => typeof value === 'string' && /^\d{6}$/.test(value), 'string');
const sceneField = createFieldValidator('Scene', value => Object.values(RoomScene).includes(value as RoomScene), 'string');

function isValidCSSValue(value: unknown, property: string): boolean {
  return isNonEmptyString(value) && typeof CSS !== 'undefined' && CSS.supports(property, value);
}

const sizeField = (property: string) => optional(createFieldValidator('Size', value => isPositiveNumber(value) || isValidCSSValue(value, property)));
const themeNameField = createFieldValidator('ThemeStyle', value => value === 'light' || value === 'dark', 'string');
const cssColorField = createFieldValidator('Color', value => isValidCSSValue(value, 'color'), 'string');

const credentialsFields: FieldTable = {
  sdkAppId: positiveIntegerField,
  userId: nonEmptyStringField,
  userSig: nonEmptyStringField,
  userName: optional(stringField),
  avatarUrl: optional(stringField),
};

const containerFields: FieldTable = {
  appendTo: validateMountTarget,
  width: sizeField('width'),
  height: sizeField('height'),
};

const themeFields: FieldTable = {
  themeStyle: optional(themeNameField),
  primaryColor: optional(cssColorField),
  backgroundColor: optional(cssColorField),
  textColor: optional(cssColorField),
};

const widgetVisibleFields: FieldTable = Object.fromEntries(
  Object.values(RoomWidget).map(widget => [widget, optional(booleanField)]),
);

const uiConfigFields: FieldTable = {
  theme: optional((value, api, field) => {
    if (isObject(value)) {
      validateFields(value, themeFields, api, field);
      return;
    }
    themeNameField(value, api, field);
  }),
  language: optional(createFieldValidator('Language', value => value === 'zh-CN' || value === 'en-US', 'string')),
  fontFamily: optional(createFieldValidator('Font', value => isValidCSSValue(value, 'font-family'), 'string')),
  icons: optional(createFieldValidator('Object', isObject, 'object')),
  participantViewUI: optional(createFieldValidator('Component', value => isObject(value) || typeof value === 'function')),
  shareLink: optional(createFieldValidator('ShareLink', value => typeof value === 'string' || typeof value === 'function')),
  contactList: optional(createFieldValidator('ContactProvider', value => typeof value === 'function', 'function')),
  widgetVisible: optional((value, api, field) => validateFields(value, widgetVisibleFields, api, field)),
};

const mediaPreferenceFields: FieldTable = {
  preferMicrophoneOn: optional(booleanField),
  preferCameraOn: optional(booleanField),
};

const joinFields: FieldTable = {
  roomId: roomIdField,
  password: optional(passwordField),
  scene: optional(sceneField),
  mediaPreference: optional((value, api, field) => validateFields(value, mediaPreferenceFields, api, field)),
  container: (value, api, field) => validateFields(value, containerFields, api, field),
};

const createAndJoinFields: FieldTable = {
  ...joinFields,
  roomName: optional(nonEmptyStringField),
  isAllMicrophoneDisabled: optional(booleanField),
  isAllCameraDisabled: optional(booleanField),
  isAllScreenShareDisabled: optional(booleanField),
  isAllMessageDisabled: optional(booleanField),
};

function validateMountTarget(value: unknown, api: string, field: string): void {
  if (typeof document === 'undefined') {
    throwInvalidParameter(api, t('RoomKitDeveloper.BrowserOnly'), t('RoomKitDeveloper.BrowserSolution'));
  }
  const rejectMountTarget = (reasonKey: string, solutionKey: string): never => (
    throwInvalidParameter(api, t(`RoomKitDeveloper.${reasonKey}`), t(`RoomKitDeveloper.${solutionKey}`), field)
  );
  let mountTarget: unknown = value;
  if (typeof value === 'string') {
    assertParameter(isNonEmptyString(value), {
      api, field, expected: t('RoomKitDeveloper.Selector'), actual: value, expectedType: 'string',
    });
    try {
      mountTarget = document.querySelector(value);
    } catch {
      rejectMountTarget('InvalidSelector', 'SelectorSolution');
    }
    if (mountTarget === null) {
      rejectMountTarget('ElementNotFound', 'ElementNotFoundSolution');
    }
  }
  if (!(mountTarget instanceof HTMLElement)) {
    rejectMountTarget(value === undefined ? 'MissingContainer' : 'InvalidContainer', 'ContainerSolution');
  }
  if (!mountTarget.isConnected) {
    rejectMountTarget('DetachedElement', 'DetachedSolution');
  }
}

export function validateArgumentCount(count: number, max: number, api: string): void {
  if (count <= max) {
    return;
  }
  throwInvalidParameter(
    api,
    max === 0
      ? t('RoomKitDeveloper.NoArguments', { api, count })
      : t('RoomKitDeveloper.TooManyArguments', { api, max, count }),
    max === 0 ? t('RoomKitDeveloper.CallWithoutArguments', { api }) : t('RoomKitDeveloper.KeepArguments', { max }),
  );
}

export function validateCredentials(value: unknown): asserts value is Credentials {
  validateFields(value, credentialsFields, 'getInstance', 'credentials');
}

export function validateJoinOptions(value: unknown, api: 'join' | 'createAndJoin'): void {
  validateFields(value, api === 'join' ? joinFields : createAndJoinFields, api, 'options');
}

export function validateEventListener(event: unknown, handler: unknown, api: 'on' | 'off'): void {
  createFieldValidator('Event', value => value === 'exited', 'string')(event, api, 'event');
  createFieldValidator('Handler', value => typeof value === 'function', 'function')(handler, api, 'handler');
}

export function validateInterceptor(action: unknown, handler: unknown): void {
  createFieldValidator('InterceptorAction', value => value === 'startScreenShare', 'string')(action, 'onWill', 'action');
  createFieldValidator('Interceptor', value => typeof value === 'function', 'function')(handler, 'onWill', 'handler');
}

export function validateScreenSourceProvider(value: unknown): void {
  const provider = value as Record<string, unknown> | null;
  if (provider === null) {
    return;
  }
  const functionField = createFieldValidator('Function', val => typeof val === 'function', 'function');
  createFieldValidator('Object', isObject, 'object')(value, 'setScreenSourceProvider', 'provider');
  functionField(provider?.getSources, 'setScreenSourceProvider', 'provider.getSources');
  functionField(provider?.selectSource, 'setScreenSourceProvider', 'provider.selectSource');
}

export function validateUIConfig(value: unknown): asserts value is UIConfig {
  validateFields(value, uiConfigFields, 'setUIConfig', 'options');
}

export function validateCoursewareList(value: unknown): void {
  const api = 'setCoursewareList';
  createFieldValidator('Array', Array.isArray, 'array')(value, api, 'coursewareList');
  const nonEmptyString = createFieldValidator('NonEmptyString', isNonEmptyString, 'string');
  (value as unknown[]).forEach((item, index) => {
    const field = `coursewareList[${index}]`;
    createFieldValidator('Object', isObject, 'object')(item, api, field);
    const courseware = item as Record<string, unknown>;
    nonEmptyString(courseware.coursewareId, api, `${field}.coursewareId`);
    nonEmptyString(courseware.url, api, `${field}.url`);
    nonEmptyString(courseware.name, api, `${field}.name`);
    if (courseware.ext !== undefined) {
      stringField(courseware.ext, api, `${field}.ext`);
    }
  });
}
