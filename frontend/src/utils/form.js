
export const toFieldMap = (fieldErrors) => {
  if (!Array.isArray(fieldErrors)) return {};

  return fieldErrors.reduce((map, item) => {
    if (item?.field && !map[item.field]) map[item.field] = item.message;
    return map;
  }, {});
};


export const splitError = (error) => {
  const fields = toFieldMap(error.fieldErrors);

  return {
    fields,
    banner: Object.keys(fields).length > 0 ? '' : error.message,
  };
};
