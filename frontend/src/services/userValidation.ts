// An optimistic conflict is local to the service, not an additional REST error code.
export class ProfileConflict extends Error {
  constructor() {
    super(
      'Данные профиля были изменены в другой вкладке или сессии. Загрузите актуальные данные перед сохранением',
    );
  }
}
