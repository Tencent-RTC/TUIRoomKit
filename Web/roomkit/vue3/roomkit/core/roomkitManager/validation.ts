import { t } from '../../base';
import { RoomKitEvent, RoomKitInterceptorAction, RoomKitLanguage, RoomKitScene, RoomKitTheme, RoomWidget } from './types';

type FieldValidator = (value: unknown, api: string, field: string) => void;
type FieldTable = Record<string, FieldValidator>;

/** Describe types rather than values so credentials never appear in error messages. */
function throwInvalidParameter(api: string, reason: string, solution: string, field?: string): never {
  throw new TypeError(`[${api}]${field ? ` ${field}:` : ''} ${reason} ${solution}`);
}

function describeValueType(value: unknown): string {
  if (value === null) {
    return 'null';
  }
  return Array.isArray(value) ? 'array' : typeof value;
}

function throwInvalidValue(api: string, field: string, actual: unknown, expectedKey: string, expectedType?: string): never {
  const expected = t(`RoomKitDeveloper.${expectedKey}`);
  const actualType = describeValueType(actual);
  let reason: string;
  if (actual === undefined) {
    reason = t('RoomKitDeveloper.MissingParameter', { field });
  } else if (expectedType && actualType !== expectedType) {
    reason = t('RoomKitDeveloper.InvalidType', { field, expectedType, actualType });
  } else if (typeof actual === 'string' && !actual.trim()) {
    reason = t('RoomKitDeveloper.EmptyString', { field });
  } else {
    reason = t('RoomKitDeveloper.InvalidValue', { field, expected });
  }
  throwInvalidParameter(api, reason, t('RoomKitDeveloper.SetParameter', { field, expected }), field);
}

const isNonEmptyString = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const isObject = (value: unknown): value is Record<string, unknown> => Object.prototype.toString.call(value) === '[object Object]';
const isPositiveNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0;

function isValidCSSValue(value: unknown, property: string): boolean {
  return isNonEmptyString(value) && typeof CSS !== 'undefined' && CSS.supports(property, value);
}

/** `expectedKey` names the `RoomKitDeveloper.*` entry describing the accepted value. */
function createFieldValidator(expectedKey: string, accepts: (value: unknown) => boolean, expectedType?: string): FieldValidator {
  return (value, api, field) => {
    if (!accepts(value)) {
      throwInvalidValue(api, field, value, expectedKey, expectedType);
    }
  };
}

function optional(validate: FieldValidator): FieldValidator {
  return (value, api, field) => {
    if (value !== undefined) {
      validate(value, api, field);
    }
  };
}

function objectOf(fields: FieldTable): FieldValidator {
  const fieldValidators = Object.entries(fields);
  const keys = Object.keys(fields);
  return (value, api, path) => {
    if (!isObject(value)) {
      throwInvalidValue(api, path, value, 'Object', 'object');
    }
    // Only nested fields need a prefix, e.g. container.width or provider[0].userId.
    const prefix = path === 'options' || path === 'credentials' ? '' : `${path}.`;
    const unknownKey = Reflect.ownKeys(value).find(key => typeof key !== 'string' || !keys.includes(key));
    if (unknownKey !== undefined) {
      const name = prefix + String(unknownKey);
      const reason = t('RoomKitDeveloper.UnknownParameter', { name });
      const solution = t('RoomKitDeveloper.RemoveParameter', { name, keys: keys.join(', ') });
      throwInvalidParameter(api, reason, solution, name);
    }
    for (const [name, validate] of fieldValidators) {
      validate(value[name], api, prefix + name);
    }
  };
}

function validateMountTarget(value: unknown, api: string, field: string): void {
  if (typeof document === 'undefined') {
    throwInvalidParameter(api, t('RoomKitDeveloper.BrowserOnly'), t('RoomKitDeveloper.BrowserSolution'));
  }
  const rejectMountTarget = (reasonKey: string, solutionKey: string): never => (
    throwInvalidParameter(api, t(`RoomKitDeveloper.${reasonKey}`), t(`RoomKitDeveloper.${solutionKey}`), field)
  );
  let mountTarget: unknown = value;
  if (typeof value === 'string') {
    if (!isNonEmptyString(value)) {
      throwInvalidValue(api, field, value, 'Selector', 'string');
    }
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
  } else if (!mountTarget.isConnected) {
    rejectMountTarget('DetachedElement', 'DetachedSolution');
  }
}

function validateArgumentCount(count: number, max: number, api: string, apiPath: string): void {
  if (count <= max) {
    return;
  }
  if (max === 0) {
    throwInvalidParameter(apiPath, t('RoomKitDeveloper.NoArguments', { api, count }), t('RoomKitDeveloper.CallWithoutArguments', { api }));
  }
  throwInvalidParameter(apiPath, t('RoomKitDeveloper.TooManyArguments', { api, max, count }), t('RoomKitDeveloper.KeepArguments', { max }));
}

function enumOf(expected: string, values: Record<string, string>): FieldValidator {
  const allowed = Object.values(values);
  return createFieldValidator(expected, value => typeof value === 'string' && allowed.includes(value), 'string');
}

const optionalString = optional(createFieldValidator('String', value => typeof value === 'string', 'string'));
const optionalNumber = optional(createFieldValidator('FiniteNumber', Number.isFinite, 'number'));
const optionalBoolean = optional(createFieldValidator('Boolean', value => typeof value === 'boolean', 'boolean'));
const nonEmptyString = createFieldValidator('NonEmptyString', isNonEmptyString, 'string');
const optionalColor = optional(createFieldValidator('Color', value => isValidCSSValue(value, 'color'), 'string'));
const optionalSize = (property: 'width' | 'height') => optional(
  createFieldValidator('Size', value => isPositiveNumber(value) || isValidCSSValue(value, property)),
);
const isFunction = (value: unknown) => typeof value === 'function';

const userProfileFields = { userName: optionalString, avatarUrl: optionalString };
const credentials = objectOf({
  sdkAppId: createFieldValidator('PositiveInteger', value => Number.isSafeInteger(value) && isPositiveNumber(value), 'number'),
  userId: nonEmptyString,
  userSig: nonEmptyString,
  ...userProfileFields,
});

const roomId = createFieldValidator('RoomId', value => isNonEmptyString(value) && /^[a-zA-Z0-9 !#$%&()+\-:;<=>?@[\]^_{|}~,.]{1,64}$/.test(value), 'string');
const commonJoinFields = {
  container: objectOf({
    appendTo: validateMountTarget,
    width: optionalSize('width'),
    height: optionalSize('height'),
  }),
  password: optional(createFieldValidator('Password', value => typeof value === 'string' && /^\d{6}$/.test(value), 'string')),
  scene: optional(enumOf('Scene', RoomKitScene)),
};
const joinFields = {
  ...commonJoinFields,
  autoOpenMicrophone: optionalBoolean,
  autoOpenCamera: optionalBoolean,
};
const creationFields = {
  roomName: optional(nonEmptyString),
  isAllMicrophoneDisabled: optionalBoolean,
  isAllCameraDisabled: optionalBoolean,
  isAllScreenShareDisabled: optionalBoolean,
  isAllMessageDisabled: optionalBoolean,
};

const widgetVisible = objectOf(Object.fromEntries(Object.values(RoomWidget).map(widget => [widget, optionalBoolean])));

function createUIConfigFields(themeStyle: FieldValidator) {
  const themeOptions = objectOf({
    themeStyle: optional(themeStyle),
    primaryColor: optionalColor,
    backgroundColor: optionalColor,
    textColor: optionalColor,
  });
  return {
    theme: optional((value, api, field) => {
      const validate = isObject(value) ? themeOptions : themeStyle;
      validate(value, api, field);
    }),
    language: optional(enumOf('Language', RoomKitLanguage)),
    fontFamily: optional(createFieldValidator('Font', value => isValidCSSValue(value, 'font-family'), 'string')),
    participantViewUI: optional(createFieldValidator('Component', value => isObject(value) || isFunction(value))),
    shareLink: optional(createFieldValidator('ShareLink', value => typeof value === 'string' || isFunction(value))),
    widgetVisible: optional(widgetVisible),
  };
}

const uiConfig = objectOf(createUIConfigFields(enumOf('ManagerThemeStyle', RoomKitTheme)));

const contact = objectOf({ userId: nonEmptyString, ...userProfileFields });
const contactProviderValidator = createFieldValidator('ContactList', isFunction);
const contactList: FieldValidator = (value, api, field) => {
  if (Array.isArray(value)) {
    value.forEach((item, index) => contact(item, api, `${field}[${index}]`));
  } else {
    contactProviderValidator(value, api, field);
  }
};

export function validateCoursewareList(value: unknown, api: string, field: string): void {
  if (!Array.isArray(value)) {
    throwInvalidValue(api, field, value, 'Array', 'array');
  }
  value.forEach((item, index) => {
    const path = `${field}[${index}]`;
    if (!isObject(item)) {
      throwInvalidValue(api, path, item, 'Object', 'object');
    }
    nonEmptyString(item.coursewareId, api, `${path}.coursewareId`);
    nonEmptyString(item.url, api, `${path}.url`);
    nonEmptyString(item.name, api, `${path}.name`);
    optionalString(item.ext, api, `${path}.ext`);
    optionalNumber(item.size, api, `${path}.size`);
    optionalNumber(item.totalPageCount, api, `${path}.totalPageCount`);
    optionalString(item.previewImageUrl, api, `${path}.previewImageUrl`);
  });
}

const eventListenerFields = {
  event: enumOf('ManagerEvent', RoomKitEvent),
  callback: createFieldValidator('Handler', isFunction, 'function'),
};

// Field order follows the public method signature, including optional arguments.
const parameterRules = {
  getInstance: { credentials },
  destroyInstance: {},
  createAndJoin: { roomId, options: objectOf({ ...joinFields, ...creationFields }) },
  join: { roomId, options: objectOf(joinFields) },
  schedule: { roomId, options: optional(objectOf({ defaultRoomName: optionalString })) },
  leave: {},
  end: {},
  setUIConfig: { options: uiConfig },
  setContactList: { provider: contactList },
  setCoursewareList: { coursewareList: validateCoursewareList },
  subscribeEvent: eventListenerFields,
  unsubscribeEvent: eventListenerFields,
  onWill: {
    action: enumOf('InterceptorAction', RoomKitInterceptorAction),
    handler: createFieldValidator('Interceptor', isFunction, 'function'),
  },
} satisfies Record<string, FieldTable>;

export function createParameterValidator<Api extends string>(namespace: string, rules: Record<Api, FieldTable>) {
  return (api: Api): MethodDecorator => {
    const apiPath = `${namespace}.${api}`;
    const fieldValidators: [string, FieldValidator][] = Object.entries(rules[api]);
    return (_target, _propertyKey, descriptor) => {
      const method = descriptor.value as (...args: unknown[]) => unknown;
      // eslint-disable-next-line no-param-reassign
      descriptor.value = function validateThenInvoke(this: unknown, ...args: unknown[]) {
        validateArgumentCount(args.length, fieldValidators.length, api, apiPath);
        fieldValidators.forEach(([field, validate], index) => validate(args[index], apiPath, field));
        return method.apply(this, args);
      } as typeof descriptor.value;
    };
  };
}

export const validateParameters = createParameterValidator('RoomKitManager', parameterRules);

export {
  commonJoinFields, creationFields, createFieldValidator, createUIConfigFields, credentials, isFunction, isObject,
  objectOf, optional, optionalBoolean, roomId,
};
export const interceptorFields = parameterRules.onWill;
