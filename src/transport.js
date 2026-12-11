'use strict';
const { EventEmitter } = require('events');

class SerialTransport extends EventEmitter {
  constructor(path, baudRate) { super(); this.on('error', () => {}); /* never let an unhandled 'error' event crash the app */ this.path = path; this.baudRate = baudRate || 38400; this.port = null; }
  open() {
    const { SerialPort } = require('serialport');
    return new Promise((resolve, reject) => {
      this.port = new SerialPort({ path: this.path, baudRate: this.baudRate, autoOpen: false, hupcl: false, rtscts: false });
      this.port.on('data', b => this.emit('data', b.toString('latin1')));
      this.port.on('close', () => this.emit('close'));
      this.port.on('error', e => this.emit('error', e));
      this.port.open(err => (err ? reject(err) : resolve()));
    });
  }
  write(s) { if (this.port && this.port.isOpen) this.port.write(s, err => { if (err) this.emit('error', err); }); else this.emit('error', new Error('port is not open')); }
  close() {
    return new Promise(res => {
      if (this.port && this.port.isOpen) this.port.close(() => res()); else res();
    });
  }
}

async function listPorts() {
  const { SerialPort } = require('serialport');
  const ports = await SerialPort.list();
  return ports.map(p => ({ path: p.path, label: [p.friendlyName, p.manufacturer].filter(Boolean).join(' - ') || p.path }));
}
module.exports = { SerialTransport, listPorts };
