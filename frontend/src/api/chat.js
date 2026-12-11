import api from './client';


//The assistant is stateless: send the whole conversation each time.

export const send = (messages) =>
  api.post('/chat', { messages }).then((r) => r.data);
