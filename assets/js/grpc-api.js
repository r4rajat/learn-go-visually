/* Interactive visuals for the gRPC Services lesson. */
(function () {
  'use strict';

  function each(list, fn) {
    for (var i = 0; i < list.length; i++) {
      fn(list[i], i);
    }
  }

  function initUnaryRpcViz(root) {
    var btn = root.querySelector('[data-role="call"]');
    var clientBox = root.querySelector('[data-role="client"]');
    var serverBox = root.querySelector('[data-role="server"]');
    var wire = root.querySelector('[data-role="wire"]');
    var caption = root.querySelector('[data-role="caption"]');
    var timer1 = null;
    var timer2 = null;

    if (!btn || !clientBox || !serverBox || !caption) return;

    btn.addEventListener('click', function () {
      if (timer1) clearTimeout(timer1);
      if (timer2) clearTimeout(timer2);

      btn.disabled = true;
      clientBox.classList.remove('is-sending');
      serverBox.classList.remove('is-done');
      serverBox.classList.add('is-waiting');
      if (wire) {
        wire.classList.remove('is-sending', 'is-returning');
      }
      caption.textContent = 'Initiating unary RPC call...';

      timer1 = setTimeout(function () {
        clientBox.classList.add('is-sending');
        if (wire) {
          wire.classList.add('is-sending');
        }
        caption.textContent = 'Client sends CreateTodo request with binary Protocol Buffer encoding over HTTP/2...';
      }, 300);

      timer2 = setTimeout(function () {
        serverBox.classList.remove('is-waiting');
        serverBox.classList.add('is-done');
        if (wire) {
          wire.classList.remove('is-sending');
          wire.classList.add('is-returning');
        }
        caption.innerHTML = 'Server receives the request, deserializes it, creates the todo in the database, and sends back a single Todo response. One request, one response.';
        btn.disabled = false;
      }, 900);
    });
  }

  function initStreamingViz(root) {
    var buttons = root.querySelectorAll('[data-stream-type]');
    var visualization = root.querySelector('[data-role="visualization"]');
    var clientLabel = root.querySelector('[data-role="client-label"]');
    var serverLabel = root.querySelector('[data-role="server-label"]');
    var caption = root.querySelector('[data-role="caption"]');

    if (!visualization || !caption) return;

    var messages = {
      server: {
        clientText: '1 request',
        serverText: 'stream of Todo',
        caption: 'Server Streaming: Client sends one request, server responds with a stream of messages. Perfect for large result sets or real-time updates.'
      },
      client: {
        clientText: 'stream of req',
        serverText: '1 response',
        caption: 'Client Streaming: Client sends a stream of messages, server responds with one response. Ideal for bulk uploads or batch operations.'
      },
      bidirectional: {
        clientText: 'send & recv',
        serverText: 'send & recv',
        caption: 'Bidirectional Streaming: Both client and server send streams of messages simultaneously. Great for chat, collaborative editing, or real-time sync.'
      }
    };

    function setPacketLabels(type) {
      var reqPackets = visualization.querySelectorAll('.stream-lane-req .stream-packet');
      var resPackets = visualization.querySelectorAll('.stream-lane-res .stream-packet');
      if (type === 'server') {
        if (reqPackets[0]) reqPackets[0].textContent = 'req';
        each(resPackets, function (p, idx) { p.textContent = 'todo ' + (idx + 1); });
      } else if (type === 'client') {
        each(reqPackets, function (p, idx) { p.textContent = 'req ' + (idx + 1); });
        if (resPackets[0]) resPackets[0].textContent = 'list';
      } else {
        each(reqPackets, function (p, idx) { p.textContent = 'req ' + (idx + 1); });
        each(resPackets, function (p, idx) { p.textContent = 'res ' + (idx + 1); });
      }
    }

    each(buttons, function (btn) {
      btn.addEventListener('click', function () {
        var type = btn.getAttribute('data-stream-type');
        var msg = messages[type];
        if (!msg) return;

        visualization.className = 'streaming-viz ' + type;
        setPacketLabels(type);
        if (clientLabel) clientLabel.textContent = msg.clientText;
        if (serverLabel) serverLabel.textContent = msg.serverText;
        caption.innerHTML = msg.caption;

        each(buttons, function (b) {
          var isOn = b === btn;
          b.classList.toggle('is-on', isOn);
          b.setAttribute('aria-pressed', isOn ? 'true' : 'false');
        });
      });
    });
  }

  function initProtobufViz(root) {
    var fields = root.querySelectorAll('[data-field]');
    var caption = root.querySelector('[data-role="caption"]');

    if (!caption) return;

    var descriptions = {
      id: 'Field 1: Unique identifier for the todo. In Protocol Buffers, each field has a number for binary encoding.',
      title: 'Field 2: The todo title. Strings are variable-length in protobuf, encoded efficiently.',
      completed: 'Field 3: Boolean flag. Booleans are 1 byte in protobuf, very efficient.',
      created_at: 'Field 4: Unix timestamp. int64 is fixed-size, perfect for timestamps.'
    };

    function selectField(field) {
      var fieldName = field.getAttribute('data-field');
      each(fields, function (f) {
        var on = f === field;
        f.classList.toggle('is-selected', on);
        f.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      caption.innerHTML = descriptions[fieldName] || 'Click a field to learn about it.';
    }

    each(fields, function (field) {
      field.addEventListener('click', function () {
        selectField(field);
      });
      field.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectField(field);
        }
      });
    });
  }

  function boot() {
    each(document.querySelectorAll('[data-viz="unary-rpc"]'), initUnaryRpcViz);
    each(document.querySelectorAll('[data-viz="streaming"]'), initStreamingViz);
    each(document.querySelectorAll('[data-viz="protobuf"]'), initProtobufViz);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
