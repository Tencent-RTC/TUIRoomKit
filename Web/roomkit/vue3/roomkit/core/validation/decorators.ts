import {
  validateArgumentCount,
  validateCoursewareList,
  validateCredentials,
  validateEventListener,
  validateInterceptor,
  validateJoinOptions,
  validateScreenSourceProvider,
  validateUIConfig,
} from './parameters';

interface ParameterRule {
  maxCount: number;
  validate?: (args: unknown[]) => void;
}

const parameterRules = {
  getInstance: { maxCount: 1, validate: ([credentials]) => validateCredentials(credentials) },
  destroyInstance: { maxCount: 0 },
  createAndJoin: { maxCount: 1, validate: ([options]) => validateJoinOptions(options, 'createAndJoin') },
  join: { maxCount: 1, validate: ([options]) => validateJoinOptions(options, 'join') },
  leave: { maxCount: 0 },
  end: { maxCount: 0 },
  on: { maxCount: 2, validate: ([event, handler]) => validateEventListener(event, handler, 'on') },
  off: { maxCount: 2, validate: ([event, handler]) => validateEventListener(event, handler, 'off') },
  onWill: { maxCount: 2, validate: ([action, handler]) => validateInterceptor(action, handler) },
  setUIConfig: { maxCount: 1, validate: ([options]) => validateUIConfig(options) },
  setScreenSourceProvider: { maxCount: 1, validate: ([provider]) => validateScreenSourceProvider(provider) },
  setCoursewareList: { maxCount: 1, validate: ([list]) => validateCoursewareList(list) },
} satisfies Record<string, ParameterRule>;

export function validateParameters(api: keyof typeof parameterRules): MethodDecorator {
  return (_target, _propertyKey, descriptor) => {
    const method = descriptor.value as (...args: unknown[]) => unknown;
    const { maxCount, validate }: ParameterRule = parameterRules[api];
    descriptor.value = function (this: unknown, ...args: unknown[]) {
      validateArgumentCount(args.length, maxCount, api);
      validate?.(args);
      return method.apply(this, args);
    } as typeof descriptor.value;
  };
}
