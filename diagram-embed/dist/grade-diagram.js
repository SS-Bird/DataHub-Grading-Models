// Grade diagram (Data Hub), bundled with D3 7.9.0 (ISC licence). Built from diagram-embed/src: don't edit here.

// node_modules/d3-dispatch/dist/d3-dispatch.mjs
var noop = { value: () => {
} };
function dispatch() {
  for (var i = 0, n = arguments.length, _ = {}, t; i < n; ++i) {
    if (!(t = arguments[i] + "") || t in _ || /[\s.]/.test(t)) throw new Error("illegal type: " + t);
    _[t] = [];
  }
  return new Dispatch(_);
}
function Dispatch(_) {
  this._ = _;
}
function parseTypenames(typenames, types) {
  return typenames.trim().split(/^|\s+/).map(function(t) {
    var name = "", i = t.indexOf(".");
    if (i >= 0) name = t.slice(i + 1), t = t.slice(0, i);
    if (t && !types.hasOwnProperty(t)) throw new Error("unknown type: " + t);
    return { type: t, name };
  });
}
Dispatch.prototype = dispatch.prototype = {
  constructor: Dispatch,
  on: function(typename, callback) {
    var _ = this._, T = parseTypenames(typename + "", _), t, i = -1, n = T.length;
    if (arguments.length < 2) {
      while (++i < n) if ((t = (typename = T[i]).type) && (t = get(_[t], typename.name))) return t;
      return;
    }
    if (callback != null && typeof callback !== "function") throw new Error("invalid callback: " + callback);
    while (++i < n) {
      if (t = (typename = T[i]).type) _[t] = set(_[t], typename.name, callback);
      else if (callback == null) for (t in _) _[t] = set(_[t], typename.name, null);
    }
    return this;
  },
  copy: function() {
    var copy = {}, _ = this._;
    for (var t in _) copy[t] = _[t].slice();
    return new Dispatch(copy);
  },
  call: function(type2, that) {
    if ((n = arguments.length - 2) > 0) for (var args = new Array(n), i = 0, n, t; i < n; ++i) args[i] = arguments[i + 2];
    if (!this._.hasOwnProperty(type2)) throw new Error("unknown type: " + type2);
    for (t = this._[type2], i = 0, n = t.length; i < n; ++i) t[i].value.apply(that, args);
  },
  apply: function(type2, that, args) {
    if (!this._.hasOwnProperty(type2)) throw new Error("unknown type: " + type2);
    for (var t = this._[type2], i = 0, n = t.length; i < n; ++i) t[i].value.apply(that, args);
  }
};
function get(type2, name) {
  for (var i = 0, n = type2.length, c; i < n; ++i) {
    if ((c = type2[i]).name === name) {
      return c.value;
    }
  }
}
function set(type2, name, callback) {
  for (var i = 0, n = type2.length; i < n; ++i) {
    if (type2[i].name === name) {
      type2[i] = noop, type2 = type2.slice(0, i).concat(type2.slice(i + 1));
      break;
    }
  }
  if (callback != null) type2.push({ name, value: callback });
  return type2;
}

// node_modules/d3-selection/dist/d3-selection.mjs
var xhtml = "http://www.w3.org/1999/xhtml";
var namespaces = {
  svg: "http://www.w3.org/2000/svg",
  xhtml,
  xlink: "http://www.w3.org/1999/xlink",
  xml: "http://www.w3.org/XML/1998/namespace",
  xmlns: "http://www.w3.org/2000/xmlns/"
};
function namespace(name) {
  var prefix = name += "", i = prefix.indexOf(":");
  if (i >= 0 && (prefix = name.slice(0, i)) !== "xmlns") name = name.slice(i + 1);
  return namespaces.hasOwnProperty(prefix) ? { space: namespaces[prefix], local: name } : name;
}
function creatorInherit(name) {
  return function() {
    var document2 = this.ownerDocument, uri = this.namespaceURI;
    return uri === xhtml && document2.documentElement.namespaceURI === xhtml ? document2.createElement(name) : document2.createElementNS(uri, name);
  };
}
function creatorFixed(fullname) {
  return function() {
    return this.ownerDocument.createElementNS(fullname.space, fullname.local);
  };
}
function creator(name) {
  var fullname = namespace(name);
  return (fullname.local ? creatorFixed : creatorInherit)(fullname);
}
function none() {
}
function selector(selector2) {
  return selector2 == null ? none : function() {
    return this.querySelector(selector2);
  };
}
function selection_select(select2) {
  if (typeof select2 !== "function") select2 = selector(select2);
  for (var groups = this._groups, m = groups.length, subgroups = new Array(m), j = 0; j < m; ++j) {
    for (var group = groups[j], n = group.length, subgroup = subgroups[j] = new Array(n), node, subnode, i = 0; i < n; ++i) {
      if ((node = group[i]) && (subnode = select2.call(node, node.__data__, i, group))) {
        if ("__data__" in node) subnode.__data__ = node.__data__;
        subgroup[i] = subnode;
      }
    }
  }
  return new Selection(subgroups, this._parents);
}
function array(x) {
  return x == null ? [] : Array.isArray(x) ? x : Array.from(x);
}
function empty() {
  return [];
}
function selectorAll(selector2) {
  return selector2 == null ? empty : function() {
    return this.querySelectorAll(selector2);
  };
}
function arrayAll(select2) {
  return function() {
    return array(select2.apply(this, arguments));
  };
}
function selection_selectAll(select2) {
  if (typeof select2 === "function") select2 = arrayAll(select2);
  else select2 = selectorAll(select2);
  for (var groups = this._groups, m = groups.length, subgroups = [], parents = [], j = 0; j < m; ++j) {
    for (var group = groups[j], n = group.length, node, i = 0; i < n; ++i) {
      if (node = group[i]) {
        subgroups.push(select2.call(node, node.__data__, i, group));
        parents.push(node);
      }
    }
  }
  return new Selection(subgroups, parents);
}
function matcher(selector2) {
  return function() {
    return this.matches(selector2);
  };
}
function childMatcher(selector2) {
  return function(node) {
    return node.matches(selector2);
  };
}
var find = Array.prototype.find;
function childFind(match) {
  return function() {
    return find.call(this.children, match);
  };
}
function childFirst() {
  return this.firstElementChild;
}
function selection_selectChild(match) {
  return this.select(match == null ? childFirst : childFind(typeof match === "function" ? match : childMatcher(match)));
}
var filter = Array.prototype.filter;
function children() {
  return Array.from(this.children);
}
function childrenFilter(match) {
  return function() {
    return filter.call(this.children, match);
  };
}
function selection_selectChildren(match) {
  return this.selectAll(match == null ? children : childrenFilter(typeof match === "function" ? match : childMatcher(match)));
}
function selection_filter(match) {
  if (typeof match !== "function") match = matcher(match);
  for (var groups = this._groups, m = groups.length, subgroups = new Array(m), j = 0; j < m; ++j) {
    for (var group = groups[j], n = group.length, subgroup = subgroups[j] = [], node, i = 0; i < n; ++i) {
      if ((node = group[i]) && match.call(node, node.__data__, i, group)) {
        subgroup.push(node);
      }
    }
  }
  return new Selection(subgroups, this._parents);
}
function sparse(update) {
  return new Array(update.length);
}
function selection_enter() {
  return new Selection(this._enter || this._groups.map(sparse), this._parents);
}
function EnterNode(parent, datum2) {
  this.ownerDocument = parent.ownerDocument;
  this.namespaceURI = parent.namespaceURI;
  this._next = null;
  this._parent = parent;
  this.__data__ = datum2;
}
EnterNode.prototype = {
  constructor: EnterNode,
  appendChild: function(child) {
    return this._parent.insertBefore(child, this._next);
  },
  insertBefore: function(child, next) {
    return this._parent.insertBefore(child, next);
  },
  querySelector: function(selector2) {
    return this._parent.querySelector(selector2);
  },
  querySelectorAll: function(selector2) {
    return this._parent.querySelectorAll(selector2);
  }
};
function constant(x) {
  return function() {
    return x;
  };
}
function bindIndex(parent, group, enter, update, exit, data) {
  var i = 0, node, groupLength = group.length, dataLength = data.length;
  for (; i < dataLength; ++i) {
    if (node = group[i]) {
      node.__data__ = data[i];
      update[i] = node;
    } else {
      enter[i] = new EnterNode(parent, data[i]);
    }
  }
  for (; i < groupLength; ++i) {
    if (node = group[i]) {
      exit[i] = node;
    }
  }
}
function bindKey(parent, group, enter, update, exit, data, key) {
  var i, node, nodeByKeyValue = /* @__PURE__ */ new Map(), groupLength = group.length, dataLength = data.length, keyValues = new Array(groupLength), keyValue;
  for (i = 0; i < groupLength; ++i) {
    if (node = group[i]) {
      keyValues[i] = keyValue = key.call(node, node.__data__, i, group) + "";
      if (nodeByKeyValue.has(keyValue)) {
        exit[i] = node;
      } else {
        nodeByKeyValue.set(keyValue, node);
      }
    }
  }
  for (i = 0; i < dataLength; ++i) {
    keyValue = key.call(parent, data[i], i, data) + "";
    if (node = nodeByKeyValue.get(keyValue)) {
      update[i] = node;
      node.__data__ = data[i];
      nodeByKeyValue.delete(keyValue);
    } else {
      enter[i] = new EnterNode(parent, data[i]);
    }
  }
  for (i = 0; i < groupLength; ++i) {
    if ((node = group[i]) && nodeByKeyValue.get(keyValues[i]) === node) {
      exit[i] = node;
    }
  }
}
function datum(node) {
  return node.__data__;
}
function selection_data(value, key) {
  if (!arguments.length) return Array.from(this, datum);
  var bind = key ? bindKey : bindIndex, parents = this._parents, groups = this._groups;
  if (typeof value !== "function") value = constant(value);
  for (var m = groups.length, update = new Array(m), enter = new Array(m), exit = new Array(m), j = 0; j < m; ++j) {
    var parent = parents[j], group = groups[j], groupLength = group.length, data = arraylike(value.call(parent, parent && parent.__data__, j, parents)), dataLength = data.length, enterGroup = enter[j] = new Array(dataLength), updateGroup = update[j] = new Array(dataLength), exitGroup = exit[j] = new Array(groupLength);
    bind(parent, group, enterGroup, updateGroup, exitGroup, data, key);
    for (var i0 = 0, i1 = 0, previous, next; i0 < dataLength; ++i0) {
      if (previous = enterGroup[i0]) {
        if (i0 >= i1) i1 = i0 + 1;
        while (!(next = updateGroup[i1]) && ++i1 < dataLength) ;
        previous._next = next || null;
      }
    }
  }
  update = new Selection(update, parents);
  update._enter = enter;
  update._exit = exit;
  return update;
}
function arraylike(data) {
  return typeof data === "object" && "length" in data ? data : Array.from(data);
}
function selection_exit() {
  return new Selection(this._exit || this._groups.map(sparse), this._parents);
}
function selection_join(onenter, onupdate, onexit) {
  var enter = this.enter(), update = this, exit = this.exit();
  if (typeof onenter === "function") {
    enter = onenter(enter);
    if (enter) enter = enter.selection();
  } else {
    enter = enter.append(onenter + "");
  }
  if (onupdate != null) {
    update = onupdate(update);
    if (update) update = update.selection();
  }
  if (onexit == null) exit.remove();
  else onexit(exit);
  return enter && update ? enter.merge(update).order() : update;
}
function selection_merge(context) {
  var selection2 = context.selection ? context.selection() : context;
  for (var groups0 = this._groups, groups1 = selection2._groups, m0 = groups0.length, m1 = groups1.length, m = Math.min(m0, m1), merges = new Array(m0), j = 0; j < m; ++j) {
    for (var group0 = groups0[j], group1 = groups1[j], n = group0.length, merge2 = merges[j] = new Array(n), node, i = 0; i < n; ++i) {
      if (node = group0[i] || group1[i]) {
        merge2[i] = node;
      }
    }
  }
  for (; j < m0; ++j) {
    merges[j] = groups0[j];
  }
  return new Selection(merges, this._parents);
}
function selection_order() {
  for (var groups = this._groups, j = -1, m = groups.length; ++j < m; ) {
    for (var group = groups[j], i = group.length - 1, next = group[i], node; --i >= 0; ) {
      if (node = group[i]) {
        if (next && node.compareDocumentPosition(next) ^ 4) next.parentNode.insertBefore(node, next);
        next = node;
      }
    }
  }
  return this;
}
function selection_sort(compare) {
  if (!compare) compare = ascending;
  function compareNode(a, b) {
    return a && b ? compare(a.__data__, b.__data__) : !a - !b;
  }
  for (var groups = this._groups, m = groups.length, sortgroups = new Array(m), j = 0; j < m; ++j) {
    for (var group = groups[j], n = group.length, sortgroup = sortgroups[j] = new Array(n), node, i = 0; i < n; ++i) {
      if (node = group[i]) {
        sortgroup[i] = node;
      }
    }
    sortgroup.sort(compareNode);
  }
  return new Selection(sortgroups, this._parents).order();
}
function ascending(a, b) {
  return a < b ? -1 : a > b ? 1 : a >= b ? 0 : NaN;
}
function selection_call() {
  var callback = arguments[0];
  arguments[0] = this;
  callback.apply(null, arguments);
  return this;
}
function selection_nodes() {
  return Array.from(this);
}
function selection_node() {
  for (var groups = this._groups, j = 0, m = groups.length; j < m; ++j) {
    for (var group = groups[j], i = 0, n = group.length; i < n; ++i) {
      var node = group[i];
      if (node) return node;
    }
  }
  return null;
}
function selection_size() {
  let size = 0;
  for (const node of this) ++size;
  return size;
}
function selection_empty() {
  return !this.node();
}
function selection_each(callback) {
  for (var groups = this._groups, j = 0, m = groups.length; j < m; ++j) {
    for (var group = groups[j], i = 0, n = group.length, node; i < n; ++i) {
      if (node = group[i]) callback.call(node, node.__data__, i, group);
    }
  }
  return this;
}
function attrRemove(name) {
  return function() {
    this.removeAttribute(name);
  };
}
function attrRemoveNS(fullname) {
  return function() {
    this.removeAttributeNS(fullname.space, fullname.local);
  };
}
function attrConstant(name, value) {
  return function() {
    this.setAttribute(name, value);
  };
}
function attrConstantNS(fullname, value) {
  return function() {
    this.setAttributeNS(fullname.space, fullname.local, value);
  };
}
function attrFunction(name, value) {
  return function() {
    var v = value.apply(this, arguments);
    if (v == null) this.removeAttribute(name);
    else this.setAttribute(name, v);
  };
}
function attrFunctionNS(fullname, value) {
  return function() {
    var v = value.apply(this, arguments);
    if (v == null) this.removeAttributeNS(fullname.space, fullname.local);
    else this.setAttributeNS(fullname.space, fullname.local, v);
  };
}
function selection_attr(name, value) {
  var fullname = namespace(name);
  if (arguments.length < 2) {
    var node = this.node();
    return fullname.local ? node.getAttributeNS(fullname.space, fullname.local) : node.getAttribute(fullname);
  }
  return this.each((value == null ? fullname.local ? attrRemoveNS : attrRemove : typeof value === "function" ? fullname.local ? attrFunctionNS : attrFunction : fullname.local ? attrConstantNS : attrConstant)(fullname, value));
}
function defaultView(node) {
  return node.ownerDocument && node.ownerDocument.defaultView || node.document && node || node.defaultView;
}
function styleRemove(name) {
  return function() {
    this.style.removeProperty(name);
  };
}
function styleConstant(name, value, priority) {
  return function() {
    this.style.setProperty(name, value, priority);
  };
}
function styleFunction(name, value, priority) {
  return function() {
    var v = value.apply(this, arguments);
    if (v == null) this.style.removeProperty(name);
    else this.style.setProperty(name, v, priority);
  };
}
function selection_style(name, value, priority) {
  return arguments.length > 1 ? this.each((value == null ? styleRemove : typeof value === "function" ? styleFunction : styleConstant)(name, value, priority == null ? "" : priority)) : styleValue(this.node(), name);
}
function styleValue(node, name) {
  return node.style.getPropertyValue(name) || defaultView(node).getComputedStyle(node, null).getPropertyValue(name);
}
function propertyRemove(name) {
  return function() {
    delete this[name];
  };
}
function propertyConstant(name, value) {
  return function() {
    this[name] = value;
  };
}
function propertyFunction(name, value) {
  return function() {
    var v = value.apply(this, arguments);
    if (v == null) delete this[name];
    else this[name] = v;
  };
}
function selection_property(name, value) {
  return arguments.length > 1 ? this.each((value == null ? propertyRemove : typeof value === "function" ? propertyFunction : propertyConstant)(name, value)) : this.node()[name];
}
function classArray(string2) {
  return string2.trim().split(/^|\s+/);
}
function classList(node) {
  return node.classList || new ClassList(node);
}
function ClassList(node) {
  this._node = node;
  this._names = classArray(node.getAttribute("class") || "");
}
ClassList.prototype = {
  add: function(name) {
    var i = this._names.indexOf(name);
    if (i < 0) {
      this._names.push(name);
      this._node.setAttribute("class", this._names.join(" "));
    }
  },
  remove: function(name) {
    var i = this._names.indexOf(name);
    if (i >= 0) {
      this._names.splice(i, 1);
      this._node.setAttribute("class", this._names.join(" "));
    }
  },
  contains: function(name) {
    return this._names.indexOf(name) >= 0;
  }
};
function classedAdd(node, names) {
  var list = classList(node), i = -1, n = names.length;
  while (++i < n) list.add(names[i]);
}
function classedRemove(node, names) {
  var list = classList(node), i = -1, n = names.length;
  while (++i < n) list.remove(names[i]);
}
function classedTrue(names) {
  return function() {
    classedAdd(this, names);
  };
}
function classedFalse(names) {
  return function() {
    classedRemove(this, names);
  };
}
function classedFunction(names, value) {
  return function() {
    (value.apply(this, arguments) ? classedAdd : classedRemove)(this, names);
  };
}
function selection_classed(name, value) {
  var names = classArray(name + "");
  if (arguments.length < 2) {
    var list = classList(this.node()), i = -1, n = names.length;
    while (++i < n) if (!list.contains(names[i])) return false;
    return true;
  }
  return this.each((typeof value === "function" ? classedFunction : value ? classedTrue : classedFalse)(names, value));
}
function textRemove() {
  this.textContent = "";
}
function textConstant(value) {
  return function() {
    this.textContent = value;
  };
}
function textFunction(value) {
  return function() {
    var v = value.apply(this, arguments);
    this.textContent = v == null ? "" : v;
  };
}
function selection_text(value) {
  return arguments.length ? this.each(value == null ? textRemove : (typeof value === "function" ? textFunction : textConstant)(value)) : this.node().textContent;
}
function htmlRemove() {
  this.innerHTML = "";
}
function htmlConstant(value) {
  return function() {
    this.innerHTML = value;
  };
}
function htmlFunction(value) {
  return function() {
    var v = value.apply(this, arguments);
    this.innerHTML = v == null ? "" : v;
  };
}
function selection_html(value) {
  return arguments.length ? this.each(value == null ? htmlRemove : (typeof value === "function" ? htmlFunction : htmlConstant)(value)) : this.node().innerHTML;
}
function raise() {
  if (this.nextSibling) this.parentNode.appendChild(this);
}
function selection_raise() {
  return this.each(raise);
}
function lower() {
  if (this.previousSibling) this.parentNode.insertBefore(this, this.parentNode.firstChild);
}
function selection_lower() {
  return this.each(lower);
}
function selection_append(name) {
  var create2 = typeof name === "function" ? name : creator(name);
  return this.select(function() {
    return this.appendChild(create2.apply(this, arguments));
  });
}
function constantNull() {
  return null;
}
function selection_insert(name, before) {
  var create2 = typeof name === "function" ? name : creator(name), select2 = before == null ? constantNull : typeof before === "function" ? before : selector(before);
  return this.select(function() {
    return this.insertBefore(create2.apply(this, arguments), select2.apply(this, arguments) || null);
  });
}
function remove() {
  var parent = this.parentNode;
  if (parent) parent.removeChild(this);
}
function selection_remove() {
  return this.each(remove);
}
function selection_cloneShallow() {
  var clone = this.cloneNode(false), parent = this.parentNode;
  return parent ? parent.insertBefore(clone, this.nextSibling) : clone;
}
function selection_cloneDeep() {
  var clone = this.cloneNode(true), parent = this.parentNode;
  return parent ? parent.insertBefore(clone, this.nextSibling) : clone;
}
function selection_clone(deep) {
  return this.select(deep ? selection_cloneDeep : selection_cloneShallow);
}
function selection_datum(value) {
  return arguments.length ? this.property("__data__", value) : this.node().__data__;
}
function contextListener(listener) {
  return function(event) {
    listener.call(this, event, this.__data__);
  };
}
function parseTypenames2(typenames) {
  return typenames.trim().split(/^|\s+/).map(function(t) {
    var name = "", i = t.indexOf(".");
    if (i >= 0) name = t.slice(i + 1), t = t.slice(0, i);
    return { type: t, name };
  });
}
function onRemove(typename) {
  return function() {
    var on = this.__on;
    if (!on) return;
    for (var j = 0, i = -1, m = on.length, o; j < m; ++j) {
      if (o = on[j], (!typename.type || o.type === typename.type) && o.name === typename.name) {
        this.removeEventListener(o.type, o.listener, o.options);
      } else {
        on[++i] = o;
      }
    }
    if (++i) on.length = i;
    else delete this.__on;
  };
}
function onAdd(typename, value, options) {
  return function() {
    var on = this.__on, o, listener = contextListener(value);
    if (on) for (var j = 0, m = on.length; j < m; ++j) {
      if ((o = on[j]).type === typename.type && o.name === typename.name) {
        this.removeEventListener(o.type, o.listener, o.options);
        this.addEventListener(o.type, o.listener = listener, o.options = options);
        o.value = value;
        return;
      }
    }
    this.addEventListener(typename.type, listener, options);
    o = { type: typename.type, name: typename.name, value, listener, options };
    if (!on) this.__on = [o];
    else on.push(o);
  };
}
function selection_on(typename, value, options) {
  var typenames = parseTypenames2(typename + ""), i, n = typenames.length, t;
  if (arguments.length < 2) {
    var on = this.node().__on;
    if (on) for (var j = 0, m = on.length, o; j < m; ++j) {
      for (i = 0, o = on[j]; i < n; ++i) {
        if ((t = typenames[i]).type === o.type && t.name === o.name) {
          return o.value;
        }
      }
    }
    return;
  }
  on = value ? onAdd : onRemove;
  for (i = 0; i < n; ++i) this.each(on(typenames[i], value, options));
  return this;
}
function dispatchEvent(node, type2, params) {
  var window2 = defaultView(node), event = window2.CustomEvent;
  if (typeof event === "function") {
    event = new event(type2, params);
  } else {
    event = window2.document.createEvent("Event");
    if (params) event.initEvent(type2, params.bubbles, params.cancelable), event.detail = params.detail;
    else event.initEvent(type2, false, false);
  }
  node.dispatchEvent(event);
}
function dispatchConstant(type2, params) {
  return function() {
    return dispatchEvent(this, type2, params);
  };
}
function dispatchFunction(type2, params) {
  return function() {
    return dispatchEvent(this, type2, params.apply(this, arguments));
  };
}
function selection_dispatch(type2, params) {
  return this.each((typeof params === "function" ? dispatchFunction : dispatchConstant)(type2, params));
}
function* selection_iterator() {
  for (var groups = this._groups, j = 0, m = groups.length; j < m; ++j) {
    for (var group = groups[j], i = 0, n = group.length, node; i < n; ++i) {
      if (node = group[i]) yield node;
    }
  }
}
var root = [null];
function Selection(groups, parents) {
  this._groups = groups;
  this._parents = parents;
}
function selection() {
  return new Selection([[document.documentElement]], root);
}
function selection_selection() {
  return this;
}
Selection.prototype = selection.prototype = {
  constructor: Selection,
  select: selection_select,
  selectAll: selection_selectAll,
  selectChild: selection_selectChild,
  selectChildren: selection_selectChildren,
  filter: selection_filter,
  data: selection_data,
  enter: selection_enter,
  exit: selection_exit,
  join: selection_join,
  merge: selection_merge,
  selection: selection_selection,
  order: selection_order,
  sort: selection_sort,
  call: selection_call,
  nodes: selection_nodes,
  node: selection_node,
  size: selection_size,
  empty: selection_empty,
  each: selection_each,
  attr: selection_attr,
  style: selection_style,
  property: selection_property,
  classed: selection_classed,
  text: selection_text,
  html: selection_html,
  raise: selection_raise,
  lower: selection_lower,
  append: selection_append,
  insert: selection_insert,
  remove: selection_remove,
  clone: selection_clone,
  datum: selection_datum,
  on: selection_on,
  dispatch: selection_dispatch,
  [Symbol.iterator]: selection_iterator
};
function select(selector2) {
  return typeof selector2 === "string" ? new Selection([[document.querySelector(selector2)]], [document.documentElement]) : new Selection([[selector2]], root);
}
var nextId = 0;
function local() {
  return new Local();
}
function Local() {
  this._ = "@" + (++nextId).toString(36);
}
Local.prototype = local.prototype = {
  constructor: Local,
  get: function(node) {
    var id2 = this._;
    while (!(id2 in node)) if (!(node = node.parentNode)) return;
    return node[id2];
  },
  set: function(node, value) {
    return node[this._] = value;
  },
  remove: function(node) {
    return this._ in node && delete node[this._];
  },
  toString: function() {
    return this._;
  }
};

// node_modules/d3-color/dist/d3-color.mjs
function define(constructor, factory, prototype) {
  constructor.prototype = factory.prototype = prototype;
  prototype.constructor = constructor;
}
function extend(parent, definition) {
  var prototype = Object.create(parent.prototype);
  for (var key in definition) prototype[key] = definition[key];
  return prototype;
}
function Color() {
}
var darker = 0.7;
var brighter = 1 / darker;
var reI = "\\s*([+-]?\\d+)\\s*";
var reN = "\\s*([+-]?(?:\\d*\\.)?\\d+(?:[eE][+-]?\\d+)?)\\s*";
var reP = "\\s*([+-]?(?:\\d*\\.)?\\d+(?:[eE][+-]?\\d+)?)%\\s*";
var reHex = /^#([0-9a-f]{3,8})$/;
var reRgbInteger = new RegExp(`^rgb\\(${reI},${reI},${reI}\\)$`);
var reRgbPercent = new RegExp(`^rgb\\(${reP},${reP},${reP}\\)$`);
var reRgbaInteger = new RegExp(`^rgba\\(${reI},${reI},${reI},${reN}\\)$`);
var reRgbaPercent = new RegExp(`^rgba\\(${reP},${reP},${reP},${reN}\\)$`);
var reHslPercent = new RegExp(`^hsl\\(${reN},${reP},${reP}\\)$`);
var reHslaPercent = new RegExp(`^hsla\\(${reN},${reP},${reP},${reN}\\)$`);
var named = {
  aliceblue: 15792383,
  antiquewhite: 16444375,
  aqua: 65535,
  aquamarine: 8388564,
  azure: 15794175,
  beige: 16119260,
  bisque: 16770244,
  black: 0,
  blanchedalmond: 16772045,
  blue: 255,
  blueviolet: 9055202,
  brown: 10824234,
  burlywood: 14596231,
  cadetblue: 6266528,
  chartreuse: 8388352,
  chocolate: 13789470,
  coral: 16744272,
  cornflowerblue: 6591981,
  cornsilk: 16775388,
  crimson: 14423100,
  cyan: 65535,
  darkblue: 139,
  darkcyan: 35723,
  darkgoldenrod: 12092939,
  darkgray: 11119017,
  darkgreen: 25600,
  darkgrey: 11119017,
  darkkhaki: 12433259,
  darkmagenta: 9109643,
  darkolivegreen: 5597999,
  darkorange: 16747520,
  darkorchid: 10040012,
  darkred: 9109504,
  darksalmon: 15308410,
  darkseagreen: 9419919,
  darkslateblue: 4734347,
  darkslategray: 3100495,
  darkslategrey: 3100495,
  darkturquoise: 52945,
  darkviolet: 9699539,
  deeppink: 16716947,
  deepskyblue: 49151,
  dimgray: 6908265,
  dimgrey: 6908265,
  dodgerblue: 2003199,
  firebrick: 11674146,
  floralwhite: 16775920,
  forestgreen: 2263842,
  fuchsia: 16711935,
  gainsboro: 14474460,
  ghostwhite: 16316671,
  gold: 16766720,
  goldenrod: 14329120,
  gray: 8421504,
  green: 32768,
  greenyellow: 11403055,
  grey: 8421504,
  honeydew: 15794160,
  hotpink: 16738740,
  indianred: 13458524,
  indigo: 4915330,
  ivory: 16777200,
  khaki: 15787660,
  lavender: 15132410,
  lavenderblush: 16773365,
  lawngreen: 8190976,
  lemonchiffon: 16775885,
  lightblue: 11393254,
  lightcoral: 15761536,
  lightcyan: 14745599,
  lightgoldenrodyellow: 16448210,
  lightgray: 13882323,
  lightgreen: 9498256,
  lightgrey: 13882323,
  lightpink: 16758465,
  lightsalmon: 16752762,
  lightseagreen: 2142890,
  lightskyblue: 8900346,
  lightslategray: 7833753,
  lightslategrey: 7833753,
  lightsteelblue: 11584734,
  lightyellow: 16777184,
  lime: 65280,
  limegreen: 3329330,
  linen: 16445670,
  magenta: 16711935,
  maroon: 8388608,
  mediumaquamarine: 6737322,
  mediumblue: 205,
  mediumorchid: 12211667,
  mediumpurple: 9662683,
  mediumseagreen: 3978097,
  mediumslateblue: 8087790,
  mediumspringgreen: 64154,
  mediumturquoise: 4772300,
  mediumvioletred: 13047173,
  midnightblue: 1644912,
  mintcream: 16121850,
  mistyrose: 16770273,
  moccasin: 16770229,
  navajowhite: 16768685,
  navy: 128,
  oldlace: 16643558,
  olive: 8421376,
  olivedrab: 7048739,
  orange: 16753920,
  orangered: 16729344,
  orchid: 14315734,
  palegoldenrod: 15657130,
  palegreen: 10025880,
  paleturquoise: 11529966,
  palevioletred: 14381203,
  papayawhip: 16773077,
  peachpuff: 16767673,
  peru: 13468991,
  pink: 16761035,
  plum: 14524637,
  powderblue: 11591910,
  purple: 8388736,
  rebeccapurple: 6697881,
  red: 16711680,
  rosybrown: 12357519,
  royalblue: 4286945,
  saddlebrown: 9127187,
  salmon: 16416882,
  sandybrown: 16032864,
  seagreen: 3050327,
  seashell: 16774638,
  sienna: 10506797,
  silver: 12632256,
  skyblue: 8900331,
  slateblue: 6970061,
  slategray: 7372944,
  slategrey: 7372944,
  snow: 16775930,
  springgreen: 65407,
  steelblue: 4620980,
  tan: 13808780,
  teal: 32896,
  thistle: 14204888,
  tomato: 16737095,
  turquoise: 4251856,
  violet: 15631086,
  wheat: 16113331,
  white: 16777215,
  whitesmoke: 16119285,
  yellow: 16776960,
  yellowgreen: 10145074
};
define(Color, color, {
  copy(channels) {
    return Object.assign(new this.constructor(), this, channels);
  },
  displayable() {
    return this.rgb().displayable();
  },
  hex: color_formatHex,
  // Deprecated! Use color.formatHex.
  formatHex: color_formatHex,
  formatHex8: color_formatHex8,
  formatHsl: color_formatHsl,
  formatRgb: color_formatRgb,
  toString: color_formatRgb
});
function color_formatHex() {
  return this.rgb().formatHex();
}
function color_formatHex8() {
  return this.rgb().formatHex8();
}
function color_formatHsl() {
  return hslConvert(this).formatHsl();
}
function color_formatRgb() {
  return this.rgb().formatRgb();
}
function color(format2) {
  var m, l;
  format2 = (format2 + "").trim().toLowerCase();
  return (m = reHex.exec(format2)) ? (l = m[1].length, m = parseInt(m[1], 16), l === 6 ? rgbn(m) : l === 3 ? new Rgb(m >> 8 & 15 | m >> 4 & 240, m >> 4 & 15 | m & 240, (m & 15) << 4 | m & 15, 1) : l === 8 ? rgba(m >> 24 & 255, m >> 16 & 255, m >> 8 & 255, (m & 255) / 255) : l === 4 ? rgba(m >> 12 & 15 | m >> 8 & 240, m >> 8 & 15 | m >> 4 & 240, m >> 4 & 15 | m & 240, ((m & 15) << 4 | m & 15) / 255) : null) : (m = reRgbInteger.exec(format2)) ? new Rgb(m[1], m[2], m[3], 1) : (m = reRgbPercent.exec(format2)) ? new Rgb(m[1] * 255 / 100, m[2] * 255 / 100, m[3] * 255 / 100, 1) : (m = reRgbaInteger.exec(format2)) ? rgba(m[1], m[2], m[3], m[4]) : (m = reRgbaPercent.exec(format2)) ? rgba(m[1] * 255 / 100, m[2] * 255 / 100, m[3] * 255 / 100, m[4]) : (m = reHslPercent.exec(format2)) ? hsla(m[1], m[2] / 100, m[3] / 100, 1) : (m = reHslaPercent.exec(format2)) ? hsla(m[1], m[2] / 100, m[3] / 100, m[4]) : named.hasOwnProperty(format2) ? rgbn(named[format2]) : format2 === "transparent" ? new Rgb(NaN, NaN, NaN, 0) : null;
}
function rgbn(n) {
  return new Rgb(n >> 16 & 255, n >> 8 & 255, n & 255, 1);
}
function rgba(r, g, b, a) {
  if (a <= 0) r = g = b = NaN;
  return new Rgb(r, g, b, a);
}
function rgbConvert(o) {
  if (!(o instanceof Color)) o = color(o);
  if (!o) return new Rgb();
  o = o.rgb();
  return new Rgb(o.r, o.g, o.b, o.opacity);
}
function rgb(r, g, b, opacity) {
  return arguments.length === 1 ? rgbConvert(r) : new Rgb(r, g, b, opacity == null ? 1 : opacity);
}
function Rgb(r, g, b, opacity) {
  this.r = +r;
  this.g = +g;
  this.b = +b;
  this.opacity = +opacity;
}
define(Rgb, rgb, extend(Color, {
  brighter(k) {
    k = k == null ? brighter : Math.pow(brighter, k);
    return new Rgb(this.r * k, this.g * k, this.b * k, this.opacity);
  },
  darker(k) {
    k = k == null ? darker : Math.pow(darker, k);
    return new Rgb(this.r * k, this.g * k, this.b * k, this.opacity);
  },
  rgb() {
    return this;
  },
  clamp() {
    return new Rgb(clampi(this.r), clampi(this.g), clampi(this.b), clampa(this.opacity));
  },
  displayable() {
    return -0.5 <= this.r && this.r < 255.5 && (-0.5 <= this.g && this.g < 255.5) && (-0.5 <= this.b && this.b < 255.5) && (0 <= this.opacity && this.opacity <= 1);
  },
  hex: rgb_formatHex,
  // Deprecated! Use color.formatHex.
  formatHex: rgb_formatHex,
  formatHex8: rgb_formatHex8,
  formatRgb: rgb_formatRgb,
  toString: rgb_formatRgb
}));
function rgb_formatHex() {
  return `#${hex(this.r)}${hex(this.g)}${hex(this.b)}`;
}
function rgb_formatHex8() {
  return `#${hex(this.r)}${hex(this.g)}${hex(this.b)}${hex((isNaN(this.opacity) ? 1 : this.opacity) * 255)}`;
}
function rgb_formatRgb() {
  const a = clampa(this.opacity);
  return `${a === 1 ? "rgb(" : "rgba("}${clampi(this.r)}, ${clampi(this.g)}, ${clampi(this.b)}${a === 1 ? ")" : `, ${a})`}`;
}
function clampa(opacity) {
  return isNaN(opacity) ? 1 : Math.max(0, Math.min(1, opacity));
}
function clampi(value) {
  return Math.max(0, Math.min(255, Math.round(value) || 0));
}
function hex(value) {
  value = clampi(value);
  return (value < 16 ? "0" : "") + value.toString(16);
}
function hsla(h, s, l, a) {
  if (a <= 0) h = s = l = NaN;
  else if (l <= 0 || l >= 1) h = s = NaN;
  else if (s <= 0) h = NaN;
  return new Hsl(h, s, l, a);
}
function hslConvert(o) {
  if (o instanceof Hsl) return new Hsl(o.h, o.s, o.l, o.opacity);
  if (!(o instanceof Color)) o = color(o);
  if (!o) return new Hsl();
  if (o instanceof Hsl) return o;
  o = o.rgb();
  var r = o.r / 255, g = o.g / 255, b = o.b / 255, min2 = Math.min(r, g, b), max2 = Math.max(r, g, b), h = NaN, s = max2 - min2, l = (max2 + min2) / 2;
  if (s) {
    if (r === max2) h = (g - b) / s + (g < b) * 6;
    else if (g === max2) h = (b - r) / s + 2;
    else h = (r - g) / s + 4;
    s /= l < 0.5 ? max2 + min2 : 2 - max2 - min2;
    h *= 60;
  } else {
    s = l > 0 && l < 1 ? 0 : h;
  }
  return new Hsl(h, s, l, o.opacity);
}
function hsl(h, s, l, opacity) {
  return arguments.length === 1 ? hslConvert(h) : new Hsl(h, s, l, opacity == null ? 1 : opacity);
}
function Hsl(h, s, l, opacity) {
  this.h = +h;
  this.s = +s;
  this.l = +l;
  this.opacity = +opacity;
}
define(Hsl, hsl, extend(Color, {
  brighter(k) {
    k = k == null ? brighter : Math.pow(brighter, k);
    return new Hsl(this.h, this.s, this.l * k, this.opacity);
  },
  darker(k) {
    k = k == null ? darker : Math.pow(darker, k);
    return new Hsl(this.h, this.s, this.l * k, this.opacity);
  },
  rgb() {
    var h = this.h % 360 + (this.h < 0) * 360, s = isNaN(h) || isNaN(this.s) ? 0 : this.s, l = this.l, m2 = l + (l < 0.5 ? l : 1 - l) * s, m1 = 2 * l - m2;
    return new Rgb(
      hsl2rgb(h >= 240 ? h - 240 : h + 120, m1, m2),
      hsl2rgb(h, m1, m2),
      hsl2rgb(h < 120 ? h + 240 : h - 120, m1, m2),
      this.opacity
    );
  },
  clamp() {
    return new Hsl(clamph(this.h), clampt(this.s), clampt(this.l), clampa(this.opacity));
  },
  displayable() {
    return (0 <= this.s && this.s <= 1 || isNaN(this.s)) && (0 <= this.l && this.l <= 1) && (0 <= this.opacity && this.opacity <= 1);
  },
  formatHsl() {
    const a = clampa(this.opacity);
    return `${a === 1 ? "hsl(" : "hsla("}${clamph(this.h)}, ${clampt(this.s) * 100}%, ${clampt(this.l) * 100}%${a === 1 ? ")" : `, ${a})`}`;
  }
}));
function clamph(value) {
  value = (value || 0) % 360;
  return value < 0 ? value + 360 : value;
}
function clampt(value) {
  return Math.max(0, Math.min(1, value || 0));
}
function hsl2rgb(h, m1, m2) {
  return (h < 60 ? m1 + (m2 - m1) * h / 60 : h < 180 ? m2 : h < 240 ? m1 + (m2 - m1) * (240 - h) / 60 : m1) * 255;
}
var radians = Math.PI / 180;
var degrees = 180 / Math.PI;
var K = 18;
var Xn = 0.96422;
var Yn = 1;
var Zn = 0.82521;
var t0 = 4 / 29;
var t1 = 6 / 29;
var t2 = 3 * t1 * t1;
var t3 = t1 * t1 * t1;
function labConvert(o) {
  if (o instanceof Lab) return new Lab(o.l, o.a, o.b, o.opacity);
  if (o instanceof Hcl) return hcl2lab(o);
  if (!(o instanceof Rgb)) o = rgbConvert(o);
  var r = rgb2lrgb(o.r), g = rgb2lrgb(o.g), b = rgb2lrgb(o.b), y = xyz2lab((0.2225045 * r + 0.7168786 * g + 0.0606169 * b) / Yn), x, z;
  if (r === g && g === b) x = z = y;
  else {
    x = xyz2lab((0.4360747 * r + 0.3850649 * g + 0.1430804 * b) / Xn);
    z = xyz2lab((0.0139322 * r + 0.0971045 * g + 0.7141733 * b) / Zn);
  }
  return new Lab(116 * y - 16, 500 * (x - y), 200 * (y - z), o.opacity);
}
function lab(l, a, b, opacity) {
  return arguments.length === 1 ? labConvert(l) : new Lab(l, a, b, opacity == null ? 1 : opacity);
}
function Lab(l, a, b, opacity) {
  this.l = +l;
  this.a = +a;
  this.b = +b;
  this.opacity = +opacity;
}
define(Lab, lab, extend(Color, {
  brighter(k) {
    return new Lab(this.l + K * (k == null ? 1 : k), this.a, this.b, this.opacity);
  },
  darker(k) {
    return new Lab(this.l - K * (k == null ? 1 : k), this.a, this.b, this.opacity);
  },
  rgb() {
    var y = (this.l + 16) / 116, x = isNaN(this.a) ? y : y + this.a / 500, z = isNaN(this.b) ? y : y - this.b / 200;
    x = Xn * lab2xyz(x);
    y = Yn * lab2xyz(y);
    z = Zn * lab2xyz(z);
    return new Rgb(
      lrgb2rgb(3.1338561 * x - 1.6168667 * y - 0.4906146 * z),
      lrgb2rgb(-0.9787684 * x + 1.9161415 * y + 0.033454 * z),
      lrgb2rgb(0.0719453 * x - 0.2289914 * y + 1.4052427 * z),
      this.opacity
    );
  }
}));
function xyz2lab(t) {
  return t > t3 ? Math.pow(t, 1 / 3) : t / t2 + t0;
}
function lab2xyz(t) {
  return t > t1 ? t * t * t : t2 * (t - t0);
}
function lrgb2rgb(x) {
  return 255 * (x <= 31308e-7 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055);
}
function rgb2lrgb(x) {
  return (x /= 255) <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
}
function hclConvert(o) {
  if (o instanceof Hcl) return new Hcl(o.h, o.c, o.l, o.opacity);
  if (!(o instanceof Lab)) o = labConvert(o);
  if (o.a === 0 && o.b === 0) return new Hcl(NaN, 0 < o.l && o.l < 100 ? 0 : NaN, o.l, o.opacity);
  var h = Math.atan2(o.b, o.a) * degrees;
  return new Hcl(h < 0 ? h + 360 : h, Math.sqrt(o.a * o.a + o.b * o.b), o.l, o.opacity);
}
function hcl(h, c, l, opacity) {
  return arguments.length === 1 ? hclConvert(h) : new Hcl(h, c, l, opacity == null ? 1 : opacity);
}
function Hcl(h, c, l, opacity) {
  this.h = +h;
  this.c = +c;
  this.l = +l;
  this.opacity = +opacity;
}
function hcl2lab(o) {
  if (isNaN(o.h)) return new Lab(o.l, 0, 0, o.opacity);
  var h = o.h * radians;
  return new Lab(o.l, Math.cos(h) * o.c, Math.sin(h) * o.c, o.opacity);
}
define(Hcl, hcl, extend(Color, {
  brighter(k) {
    return new Hcl(this.h, this.c, this.l + K * (k == null ? 1 : k), this.opacity);
  },
  darker(k) {
    return new Hcl(this.h, this.c, this.l - K * (k == null ? 1 : k), this.opacity);
  },
  rgb() {
    return hcl2lab(this).rgb();
  }
}));
var A = -0.14861;
var B = 1.78277;
var C = -0.29227;
var D = -0.90649;
var E = 1.97294;
var ED = E * D;
var EB = E * B;
var BC_DA = B * C - D * A;
function cubehelixConvert(o) {
  if (o instanceof Cubehelix) return new Cubehelix(o.h, o.s, o.l, o.opacity);
  if (!(o instanceof Rgb)) o = rgbConvert(o);
  var r = o.r / 255, g = o.g / 255, b = o.b / 255, l = (BC_DA * b + ED * r - EB * g) / (BC_DA + ED - EB), bl = b - l, k = (E * (g - l) - C * bl) / D, s = Math.sqrt(k * k + bl * bl) / (E * l * (1 - l)), h = s ? Math.atan2(k, bl) * degrees - 120 : NaN;
  return new Cubehelix(h < 0 ? h + 360 : h, s, l, o.opacity);
}
function cubehelix(h, s, l, opacity) {
  return arguments.length === 1 ? cubehelixConvert(h) : new Cubehelix(h, s, l, opacity == null ? 1 : opacity);
}
function Cubehelix(h, s, l, opacity) {
  this.h = +h;
  this.s = +s;
  this.l = +l;
  this.opacity = +opacity;
}
define(Cubehelix, cubehelix, extend(Color, {
  brighter(k) {
    k = k == null ? brighter : Math.pow(brighter, k);
    return new Cubehelix(this.h, this.s, this.l * k, this.opacity);
  },
  darker(k) {
    k = k == null ? darker : Math.pow(darker, k);
    return new Cubehelix(this.h, this.s, this.l * k, this.opacity);
  },
  rgb() {
    var h = isNaN(this.h) ? 0 : (this.h + 120) * radians, l = +this.l, a = isNaN(this.s) ? 0 : this.s * l * (1 - l), cosh2 = Math.cos(h), sinh2 = Math.sin(h);
    return new Rgb(
      255 * (l + a * (A * cosh2 + B * sinh2)),
      255 * (l + a * (C * cosh2 + D * sinh2)),
      255 * (l + a * (E * cosh2)),
      this.opacity
    );
  }
}));

// node_modules/d3-interpolate/dist/d3-interpolate.mjs
function basis(t12, v0, v1, v2, v3) {
  var t22 = t12 * t12, t32 = t22 * t12;
  return ((1 - 3 * t12 + 3 * t22 - t32) * v0 + (4 - 6 * t22 + 3 * t32) * v1 + (1 + 3 * t12 + 3 * t22 - 3 * t32) * v2 + t32 * v3) / 6;
}
function basis$1(values) {
  var n = values.length - 1;
  return function(t) {
    var i = t <= 0 ? t = 0 : t >= 1 ? (t = 1, n - 1) : Math.floor(t * n), v1 = values[i], v2 = values[i + 1], v0 = i > 0 ? values[i - 1] : 2 * v1 - v2, v3 = i < n - 1 ? values[i + 2] : 2 * v2 - v1;
    return basis((t - i / n) * n, v0, v1, v2, v3);
  };
}
function basisClosed(values) {
  var n = values.length;
  return function(t) {
    var i = Math.floor(((t %= 1) < 0 ? ++t : t) * n), v0 = values[(i + n - 1) % n], v1 = values[i % n], v2 = values[(i + 1) % n], v3 = values[(i + 2) % n];
    return basis((t - i / n) * n, v0, v1, v2, v3);
  };
}
var constant2 = (x) => () => x;
function linear(a, d) {
  return function(t) {
    return a + t * d;
  };
}
function exponential(a, b, y) {
  return a = Math.pow(a, y), b = Math.pow(b, y) - a, y = 1 / y, function(t) {
    return Math.pow(a + t * b, y);
  };
}
function hue$1(a, b) {
  var d = b - a;
  return d ? linear(a, d > 180 || d < -180 ? d - 360 * Math.round(d / 360) : d) : constant2(isNaN(a) ? b : a);
}
function gamma(y) {
  return (y = +y) === 1 ? nogamma : function(a, b) {
    return b - a ? exponential(a, b, y) : constant2(isNaN(a) ? b : a);
  };
}
function nogamma(a, b) {
  var d = b - a;
  return d ? linear(a, d) : constant2(isNaN(a) ? b : a);
}
var rgb2 = function rgbGamma(y) {
  var color2 = gamma(y);
  function rgb4(start2, end) {
    var r = color2((start2 = rgb(start2)).r, (end = rgb(end)).r), g = color2(start2.g, end.g), b = color2(start2.b, end.b), opacity = nogamma(start2.opacity, end.opacity);
    return function(t) {
      start2.r = r(t);
      start2.g = g(t);
      start2.b = b(t);
      start2.opacity = opacity(t);
      return start2 + "";
    };
  }
  rgb4.gamma = rgbGamma;
  return rgb4;
}(1);
function rgbSpline(spline) {
  return function(colors) {
    var n = colors.length, r = new Array(n), g = new Array(n), b = new Array(n), i, color2;
    for (i = 0; i < n; ++i) {
      color2 = rgb(colors[i]);
      r[i] = color2.r || 0;
      g[i] = color2.g || 0;
      b[i] = color2.b || 0;
    }
    r = spline(r);
    g = spline(g);
    b = spline(b);
    color2.opacity = 1;
    return function(t) {
      color2.r = r(t);
      color2.g = g(t);
      color2.b = b(t);
      return color2 + "";
    };
  };
}
var rgbBasis = rgbSpline(basis$1);
var rgbBasisClosed = rgbSpline(basisClosed);
function number(a, b) {
  return a = +a, b = +b, function(t) {
    return a * (1 - t) + b * t;
  };
}
var reA = /[-+]?(?:\d+\.?\d*|\.?\d+)(?:[eE][-+]?\d+)?/g;
var reB = new RegExp(reA.source, "g");
function zero(b) {
  return function() {
    return b;
  };
}
function one(b) {
  return function(t) {
    return b(t) + "";
  };
}
function string(a, b) {
  var bi = reA.lastIndex = reB.lastIndex = 0, am, bm, bs, i = -1, s = [], q = [];
  a = a + "", b = b + "";
  while ((am = reA.exec(a)) && (bm = reB.exec(b))) {
    if ((bs = bm.index) > bi) {
      bs = b.slice(bi, bs);
      if (s[i]) s[i] += bs;
      else s[++i] = bs;
    }
    if ((am = am[0]) === (bm = bm[0])) {
      if (s[i]) s[i] += bm;
      else s[++i] = bm;
    } else {
      s[++i] = null;
      q.push({ i, x: number(am, bm) });
    }
    bi = reB.lastIndex;
  }
  if (bi < b.length) {
    bs = b.slice(bi);
    if (s[i]) s[i] += bs;
    else s[++i] = bs;
  }
  return s.length < 2 ? q[0] ? one(q[0].x) : zero(b) : (b = q.length, function(t) {
    for (var i2 = 0, o; i2 < b; ++i2) s[(o = q[i2]).i] = o.x(t);
    return s.join("");
  });
}
var degrees2 = 180 / Math.PI;
var identity = {
  translateX: 0,
  translateY: 0,
  rotate: 0,
  skewX: 0,
  scaleX: 1,
  scaleY: 1
};
function decompose(a, b, c, d, e, f) {
  var scaleX, scaleY, skewX;
  if (scaleX = Math.sqrt(a * a + b * b)) a /= scaleX, b /= scaleX;
  if (skewX = a * c + b * d) c -= a * skewX, d -= b * skewX;
  if (scaleY = Math.sqrt(c * c + d * d)) c /= scaleY, d /= scaleY, skewX /= scaleY;
  if (a * d < b * c) a = -a, b = -b, skewX = -skewX, scaleX = -scaleX;
  return {
    translateX: e,
    translateY: f,
    rotate: Math.atan2(b, a) * degrees2,
    skewX: Math.atan(skewX) * degrees2,
    scaleX,
    scaleY
  };
}
var svgNode;
function parseCss(value) {
  const m = new (typeof DOMMatrix === "function" ? DOMMatrix : WebKitCSSMatrix)(value + "");
  return m.isIdentity ? identity : decompose(m.a, m.b, m.c, m.d, m.e, m.f);
}
function parseSvg(value) {
  if (value == null) return identity;
  if (!svgNode) svgNode = document.createElementNS("http://www.w3.org/2000/svg", "g");
  svgNode.setAttribute("transform", value);
  if (!(value = svgNode.transform.baseVal.consolidate())) return identity;
  value = value.matrix;
  return decompose(value.a, value.b, value.c, value.d, value.e, value.f);
}
function interpolateTransform(parse, pxComma, pxParen, degParen) {
  function pop(s) {
    return s.length ? s.pop() + " " : "";
  }
  function translate2(xa, ya, xb, yb, s, q) {
    if (xa !== xb || ya !== yb) {
      var i = s.push("translate(", null, pxComma, null, pxParen);
      q.push({ i: i - 4, x: number(xa, xb) }, { i: i - 2, x: number(ya, yb) });
    } else if (xb || yb) {
      s.push("translate(" + xb + pxComma + yb + pxParen);
    }
  }
  function rotate(a, b, s, q) {
    if (a !== b) {
      if (a - b > 180) b += 360;
      else if (b - a > 180) a += 360;
      q.push({ i: s.push(pop(s) + "rotate(", null, degParen) - 2, x: number(a, b) });
    } else if (b) {
      s.push(pop(s) + "rotate(" + b + degParen);
    }
  }
  function skewX(a, b, s, q) {
    if (a !== b) {
      q.push({ i: s.push(pop(s) + "skewX(", null, degParen) - 2, x: number(a, b) });
    } else if (b) {
      s.push(pop(s) + "skewX(" + b + degParen);
    }
  }
  function scale(xa, ya, xb, yb, s, q) {
    if (xa !== xb || ya !== yb) {
      var i = s.push(pop(s) + "scale(", null, ",", null, ")");
      q.push({ i: i - 4, x: number(xa, xb) }, { i: i - 2, x: number(ya, yb) });
    } else if (xb !== 1 || yb !== 1) {
      s.push(pop(s) + "scale(" + xb + "," + yb + ")");
    }
  }
  return function(a, b) {
    var s = [], q = [];
    a = parse(a), b = parse(b);
    translate2(a.translateX, a.translateY, b.translateX, b.translateY, s, q);
    rotate(a.rotate, b.rotate, s, q);
    skewX(a.skewX, b.skewX, s, q);
    scale(a.scaleX, a.scaleY, b.scaleX, b.scaleY, s, q);
    a = b = null;
    return function(t) {
      var i = -1, n = q.length, o;
      while (++i < n) s[(o = q[i]).i] = o.x(t);
      return s.join("");
    };
  };
}
var interpolateTransformCss = interpolateTransform(parseCss, "px, ", "px)", "deg)");
var interpolateTransformSvg = interpolateTransform(parseSvg, ", ", ")", ")");
var epsilon2 = 1e-12;
function cosh(x) {
  return ((x = Math.exp(x)) + 1 / x) / 2;
}
function sinh(x) {
  return ((x = Math.exp(x)) - 1 / x) / 2;
}
function tanh(x) {
  return ((x = Math.exp(2 * x)) - 1) / (x + 1);
}
var zoom = function zoomRho(rho, rho2, rho4) {
  function zoom2(p0, p1) {
    var ux0 = p0[0], uy0 = p0[1], w0 = p0[2], ux1 = p1[0], uy1 = p1[1], w1 = p1[2], dx = ux1 - ux0, dy = uy1 - uy0, d2 = dx * dx + dy * dy, i, S;
    if (d2 < epsilon2) {
      S = Math.log(w1 / w0) / rho;
      i = function(t) {
        return [
          ux0 + t * dx,
          uy0 + t * dy,
          w0 * Math.exp(rho * t * S)
        ];
      };
    } else {
      var d1 = Math.sqrt(d2), b02 = (w1 * w1 - w0 * w0 + rho4 * d2) / (2 * w0 * rho2 * d1), b12 = (w1 * w1 - w0 * w0 - rho4 * d2) / (2 * w1 * rho2 * d1), r0 = Math.log(Math.sqrt(b02 * b02 + 1) - b02), r1 = Math.log(Math.sqrt(b12 * b12 + 1) - b12);
      S = (r1 - r0) / rho;
      i = function(t) {
        var s = t * S, coshr0 = cosh(r0), u = w0 / (rho2 * d1) * (coshr0 * tanh(rho * s + r0) - sinh(r0));
        return [
          ux0 + u * dx,
          uy0 + u * dy,
          w0 * coshr0 / cosh(rho * s + r0)
        ];
      };
    }
    i.duration = Math.abs(S) * 1e3 * rho / Math.SQRT2;
    return i;
  }
  zoom2.rho = function(_) {
    var _1 = Math.max(1e-3, +_), _2 = _1 * _1, _4 = _2 * _2;
    return zoomRho(_1, _2, _4);
  };
  return zoom2;
}(Math.SQRT2, 2, 4);
function hsl2(hue) {
  return function(start2, end) {
    var h = hue((start2 = hsl(start2)).h, (end = hsl(end)).h), s = nogamma(start2.s, end.s), l = nogamma(start2.l, end.l), opacity = nogamma(start2.opacity, end.opacity);
    return function(t) {
      start2.h = h(t);
      start2.s = s(t);
      start2.l = l(t);
      start2.opacity = opacity(t);
      return start2 + "";
    };
  };
}
var hsl_default = hsl2(hue$1);
var hslLong = hsl2(nogamma);
function hcl2(hue) {
  return function(start2, end) {
    var h = hue((start2 = hcl(start2)).h, (end = hcl(end)).h), c = nogamma(start2.c, end.c), l = nogamma(start2.l, end.l), opacity = nogamma(start2.opacity, end.opacity);
    return function(t) {
      start2.h = h(t);
      start2.c = c(t);
      start2.l = l(t);
      start2.opacity = opacity(t);
      return start2 + "";
    };
  };
}
var hcl_default = hcl2(hue$1);
var hclLong = hcl2(nogamma);
function cubehelix2(hue) {
  return function cubehelixGamma(y) {
    y = +y;
    function cubehelix3(start2, end) {
      var h = hue((start2 = cubehelix(start2)).h, (end = cubehelix(end)).h), s = nogamma(start2.s, end.s), l = nogamma(start2.l, end.l), opacity = nogamma(start2.opacity, end.opacity);
      return function(t) {
        start2.h = h(t);
        start2.s = s(t);
        start2.l = l(Math.pow(t, y));
        start2.opacity = opacity(t);
        return start2 + "";
      };
    }
    cubehelix3.gamma = cubehelixGamma;
    return cubehelix3;
  }(1);
}
var cubehelix_default = cubehelix2(hue$1);
var cubehelixLong = cubehelix2(nogamma);

// node_modules/d3-timer/dist/d3-timer.mjs
var frame = 0;
var timeout$1 = 0;
var interval$1 = 0;
var pokeDelay = 1e3;
var taskHead;
var taskTail;
var clockLast = 0;
var clockNow = 0;
var clockSkew = 0;
var clock = typeof performance === "object" && performance.now ? performance : Date;
var setFrame = typeof window === "object" && window.requestAnimationFrame ? window.requestAnimationFrame.bind(window) : function(f) {
  setTimeout(f, 17);
};
function now() {
  return clockNow || (setFrame(clearNow), clockNow = clock.now() + clockSkew);
}
function clearNow() {
  clockNow = 0;
}
function Timer() {
  this._call = this._time = this._next = null;
}
Timer.prototype = timer.prototype = {
  constructor: Timer,
  restart: function(callback, delay, time) {
    if (typeof callback !== "function") throw new TypeError("callback is not a function");
    time = (time == null ? now() : +time) + (delay == null ? 0 : +delay);
    if (!this._next && taskTail !== this) {
      if (taskTail) taskTail._next = this;
      else taskHead = this;
      taskTail = this;
    }
    this._call = callback;
    this._time = time;
    sleep();
  },
  stop: function() {
    if (this._call) {
      this._call = null;
      this._time = Infinity;
      sleep();
    }
  }
};
function timer(callback, delay, time) {
  var t = new Timer();
  t.restart(callback, delay, time);
  return t;
}
function timerFlush() {
  now();
  ++frame;
  var t = taskHead, e;
  while (t) {
    if ((e = clockNow - t._time) >= 0) t._call.call(void 0, e);
    t = t._next;
  }
  --frame;
}
function wake() {
  clockNow = (clockLast = clock.now()) + clockSkew;
  frame = timeout$1 = 0;
  try {
    timerFlush();
  } finally {
    frame = 0;
    nap();
    clockNow = 0;
  }
}
function poke() {
  var now2 = clock.now(), delay = now2 - clockLast;
  if (delay > pokeDelay) clockSkew -= delay, clockLast = now2;
}
function nap() {
  var t02, t12 = taskHead, t22, time = Infinity;
  while (t12) {
    if (t12._call) {
      if (time > t12._time) time = t12._time;
      t02 = t12, t12 = t12._next;
    } else {
      t22 = t12._next, t12._next = null;
      t12 = t02 ? t02._next = t22 : taskHead = t22;
    }
  }
  taskTail = t02;
  sleep(time);
}
function sleep(time) {
  if (frame) return;
  if (timeout$1) timeout$1 = clearTimeout(timeout$1);
  var delay = time - clockNow;
  if (delay > 24) {
    if (time < Infinity) timeout$1 = setTimeout(wake, Math.ceil(time - clock.now() - clockSkew) + 1);
    if (interval$1) interval$1 = clearInterval(interval$1);
  } else {
    if (!interval$1) clockLast = clock.now(), interval$1 = setInterval(poke, pokeDelay);
    frame = 1, setFrame(wake);
  }
}
function timeout(callback, delay, time) {
  var t = new Timer();
  delay = delay == null ? 0 : +delay;
  t.restart((elapsed) => {
    t.stop();
    callback(elapsed + delay);
  }, delay, time);
  return t;
}

// node_modules/d3-ease/dist/d3-ease.mjs
function cubicInOut(t) {
  return ((t *= 2) <= 1 ? t * t * t : (t -= 2) * t * t + 2) / 2;
}
var exponent = 3;
var polyIn = function custom(e) {
  e = +e;
  function polyIn2(t) {
    return Math.pow(t, e);
  }
  polyIn2.exponent = custom;
  return polyIn2;
}(exponent);
var polyOut = function custom2(e) {
  e = +e;
  function polyOut2(t) {
    return 1 - Math.pow(1 - t, e);
  }
  polyOut2.exponent = custom2;
  return polyOut2;
}(exponent);
var polyInOut = function custom3(e) {
  e = +e;
  function polyInOut2(t) {
    return ((t *= 2) <= 1 ? Math.pow(t, e) : 2 - Math.pow(2 - t, e)) / 2;
  }
  polyInOut2.exponent = custom3;
  return polyInOut2;
}(exponent);
var pi = Math.PI;
var halfPi = pi / 2;
function tpmt(x) {
  return (Math.pow(2, -10 * x) - 9765625e-10) * 1.0009775171065494;
}
var b1 = 4 / 11;
var b2 = 6 / 11;
var b3 = 8 / 11;
var b4 = 3 / 4;
var b5 = 9 / 11;
var b6 = 10 / 11;
var b7 = 15 / 16;
var b8 = 21 / 22;
var b9 = 63 / 64;
var b0 = 1 / b1 / b1;
var overshoot = 1.70158;
var backIn = function custom4(s) {
  s = +s;
  function backIn2(t) {
    return (t = +t) * t * (s * (t - 1) + t);
  }
  backIn2.overshoot = custom4;
  return backIn2;
}(overshoot);
var backOut = function custom5(s) {
  s = +s;
  function backOut2(t) {
    return --t * t * ((t + 1) * s + t) + 1;
  }
  backOut2.overshoot = custom5;
  return backOut2;
}(overshoot);
var backInOut = function custom6(s) {
  s = +s;
  function backInOut2(t) {
    return ((t *= 2) < 1 ? t * t * ((s + 1) * t - s) : (t -= 2) * t * ((s + 1) * t + s) + 2) / 2;
  }
  backInOut2.overshoot = custom6;
  return backInOut2;
}(overshoot);
var tau = 2 * Math.PI;
var amplitude = 1;
var period = 0.3;
var elasticIn = function custom7(a, p) {
  var s = Math.asin(1 / (a = Math.max(1, a))) * (p /= tau);
  function elasticIn2(t) {
    return a * tpmt(- --t) * Math.sin((s - t) / p);
  }
  elasticIn2.amplitude = function(a2) {
    return custom7(a2, p * tau);
  };
  elasticIn2.period = function(p2) {
    return custom7(a, p2);
  };
  return elasticIn2;
}(amplitude, period);
var elasticOut = function custom8(a, p) {
  var s = Math.asin(1 / (a = Math.max(1, a))) * (p /= tau);
  function elasticOut2(t) {
    return 1 - a * tpmt(t = +t) * Math.sin((t + s) / p);
  }
  elasticOut2.amplitude = function(a2) {
    return custom8(a2, p * tau);
  };
  elasticOut2.period = function(p2) {
    return custom8(a, p2);
  };
  return elasticOut2;
}(amplitude, period);
var elasticInOut = function custom9(a, p) {
  var s = Math.asin(1 / (a = Math.max(1, a))) * (p /= tau);
  function elasticInOut2(t) {
    return ((t = t * 2 - 1) < 0 ? a * tpmt(-t) * Math.sin((s - t) / p) : 2 - a * tpmt(t) * Math.sin((s + t) / p)) / 2;
  }
  elasticInOut2.amplitude = function(a2) {
    return custom9(a2, p * tau);
  };
  elasticInOut2.period = function(p2) {
    return custom9(a, p2);
  };
  return elasticInOut2;
}(amplitude, period);

// node_modules/d3-transition/dist/d3-transition.mjs
var emptyOn = dispatch("start", "end", "cancel", "interrupt");
var emptyTween = [];
var CREATED = 0;
var SCHEDULED = 1;
var STARTING = 2;
var STARTED = 3;
var RUNNING = 4;
var ENDING = 5;
var ENDED = 6;
function schedule(node, name, id2, index, group, timing) {
  var schedules = node.__transition;
  if (!schedules) node.__transition = {};
  else if (id2 in schedules) return;
  create(node, id2, {
    name,
    index,
    // For context during callback.
    group,
    // For context during callback.
    on: emptyOn,
    tween: emptyTween,
    time: timing.time,
    delay: timing.delay,
    duration: timing.duration,
    ease: timing.ease,
    timer: null,
    state: CREATED
  });
}
function init(node, id2) {
  var schedule2 = get2(node, id2);
  if (schedule2.state > CREATED) throw new Error("too late; already scheduled");
  return schedule2;
}
function set2(node, id2) {
  var schedule2 = get2(node, id2);
  if (schedule2.state > STARTED) throw new Error("too late; already running");
  return schedule2;
}
function get2(node, id2) {
  var schedule2 = node.__transition;
  if (!schedule2 || !(schedule2 = schedule2[id2])) throw new Error("transition not found");
  return schedule2;
}
function create(node, id2, self) {
  var schedules = node.__transition, tween;
  schedules[id2] = self;
  self.timer = timer(schedule2, 0, self.time);
  function schedule2(elapsed) {
    self.state = SCHEDULED;
    self.timer.restart(start2, self.delay, self.time);
    if (self.delay <= elapsed) start2(elapsed - self.delay);
  }
  function start2(elapsed) {
    var i, j, n, o;
    if (self.state !== SCHEDULED) return stop();
    for (i in schedules) {
      o = schedules[i];
      if (o.name !== self.name) continue;
      if (o.state === STARTED) return timeout(start2);
      if (o.state === RUNNING) {
        o.state = ENDED;
        o.timer.stop();
        o.on.call("interrupt", node, node.__data__, o.index, o.group);
        delete schedules[i];
      } else if (+i < id2) {
        o.state = ENDED;
        o.timer.stop();
        o.on.call("cancel", node, node.__data__, o.index, o.group);
        delete schedules[i];
      }
    }
    timeout(function() {
      if (self.state === STARTED) {
        self.state = RUNNING;
        self.timer.restart(tick, self.delay, self.time);
        tick(elapsed);
      }
    });
    self.state = STARTING;
    self.on.call("start", node, node.__data__, self.index, self.group);
    if (self.state !== STARTING) return;
    self.state = STARTED;
    tween = new Array(n = self.tween.length);
    for (i = 0, j = -1; i < n; ++i) {
      if (o = self.tween[i].value.call(node, node.__data__, self.index, self.group)) {
        tween[++j] = o;
      }
    }
    tween.length = j + 1;
  }
  function tick(elapsed) {
    var t = elapsed < self.duration ? self.ease.call(null, elapsed / self.duration) : (self.timer.restart(stop), self.state = ENDING, 1), i = -1, n = tween.length;
    while (++i < n) {
      tween[i].call(node, t);
    }
    if (self.state === ENDING) {
      self.on.call("end", node, node.__data__, self.index, self.group);
      stop();
    }
  }
  function stop() {
    self.state = ENDED;
    self.timer.stop();
    delete schedules[id2];
    for (var i in schedules) return;
    delete node.__transition;
  }
}
function interrupt(node, name) {
  var schedules = node.__transition, schedule2, active, empty2 = true, i;
  if (!schedules) return;
  name = name == null ? null : name + "";
  for (i in schedules) {
    if ((schedule2 = schedules[i]).name !== name) {
      empty2 = false;
      continue;
    }
    active = schedule2.state > STARTING && schedule2.state < ENDING;
    schedule2.state = ENDED;
    schedule2.timer.stop();
    schedule2.on.call(active ? "interrupt" : "cancel", node, node.__data__, schedule2.index, schedule2.group);
    delete schedules[i];
  }
  if (empty2) delete node.__transition;
}
function selection_interrupt(name) {
  return this.each(function() {
    interrupt(this, name);
  });
}
function tweenRemove(id2, name) {
  var tween0, tween1;
  return function() {
    var schedule2 = set2(this, id2), tween = schedule2.tween;
    if (tween !== tween0) {
      tween1 = tween0 = tween;
      for (var i = 0, n = tween1.length; i < n; ++i) {
        if (tween1[i].name === name) {
          tween1 = tween1.slice();
          tween1.splice(i, 1);
          break;
        }
      }
    }
    schedule2.tween = tween1;
  };
}
function tweenFunction(id2, name, value) {
  var tween0, tween1;
  if (typeof value !== "function") throw new Error();
  return function() {
    var schedule2 = set2(this, id2), tween = schedule2.tween;
    if (tween !== tween0) {
      tween1 = (tween0 = tween).slice();
      for (var t = { name, value }, i = 0, n = tween1.length; i < n; ++i) {
        if (tween1[i].name === name) {
          tween1[i] = t;
          break;
        }
      }
      if (i === n) tween1.push(t);
    }
    schedule2.tween = tween1;
  };
}
function transition_tween(name, value) {
  var id2 = this._id;
  name += "";
  if (arguments.length < 2) {
    var tween = get2(this.node(), id2).tween;
    for (var i = 0, n = tween.length, t; i < n; ++i) {
      if ((t = tween[i]).name === name) {
        return t.value;
      }
    }
    return null;
  }
  return this.each((value == null ? tweenRemove : tweenFunction)(id2, name, value));
}
function tweenValue(transition2, name, value) {
  var id2 = transition2._id;
  transition2.each(function() {
    var schedule2 = set2(this, id2);
    (schedule2.value || (schedule2.value = {}))[name] = value.apply(this, arguments);
  });
  return function(node) {
    return get2(node, id2).value[name];
  };
}
function interpolate(a, b) {
  var c;
  return (typeof b === "number" ? number : b instanceof color ? rgb2 : (c = color(b)) ? (b = c, rgb2) : string)(a, b);
}
function attrRemove2(name) {
  return function() {
    this.removeAttribute(name);
  };
}
function attrRemoveNS2(fullname) {
  return function() {
    this.removeAttributeNS(fullname.space, fullname.local);
  };
}
function attrConstant2(name, interpolate2, value1) {
  var string00, string1 = value1 + "", interpolate0;
  return function() {
    var string0 = this.getAttribute(name);
    return string0 === string1 ? null : string0 === string00 ? interpolate0 : interpolate0 = interpolate2(string00 = string0, value1);
  };
}
function attrConstantNS2(fullname, interpolate2, value1) {
  var string00, string1 = value1 + "", interpolate0;
  return function() {
    var string0 = this.getAttributeNS(fullname.space, fullname.local);
    return string0 === string1 ? null : string0 === string00 ? interpolate0 : interpolate0 = interpolate2(string00 = string0, value1);
  };
}
function attrFunction2(name, interpolate2, value) {
  var string00, string10, interpolate0;
  return function() {
    var string0, value1 = value(this), string1;
    if (value1 == null) return void this.removeAttribute(name);
    string0 = this.getAttribute(name);
    string1 = value1 + "";
    return string0 === string1 ? null : string0 === string00 && string1 === string10 ? interpolate0 : (string10 = string1, interpolate0 = interpolate2(string00 = string0, value1));
  };
}
function attrFunctionNS2(fullname, interpolate2, value) {
  var string00, string10, interpolate0;
  return function() {
    var string0, value1 = value(this), string1;
    if (value1 == null) return void this.removeAttributeNS(fullname.space, fullname.local);
    string0 = this.getAttributeNS(fullname.space, fullname.local);
    string1 = value1 + "";
    return string0 === string1 ? null : string0 === string00 && string1 === string10 ? interpolate0 : (string10 = string1, interpolate0 = interpolate2(string00 = string0, value1));
  };
}
function transition_attr(name, value) {
  var fullname = namespace(name), i = fullname === "transform" ? interpolateTransformSvg : interpolate;
  return this.attrTween(name, typeof value === "function" ? (fullname.local ? attrFunctionNS2 : attrFunction2)(fullname, i, tweenValue(this, "attr." + name, value)) : value == null ? (fullname.local ? attrRemoveNS2 : attrRemove2)(fullname) : (fullname.local ? attrConstantNS2 : attrConstant2)(fullname, i, value));
}
function attrInterpolate(name, i) {
  return function(t) {
    this.setAttribute(name, i.call(this, t));
  };
}
function attrInterpolateNS(fullname, i) {
  return function(t) {
    this.setAttributeNS(fullname.space, fullname.local, i.call(this, t));
  };
}
function attrTweenNS(fullname, value) {
  var t02, i0;
  function tween() {
    var i = value.apply(this, arguments);
    if (i !== i0) t02 = (i0 = i) && attrInterpolateNS(fullname, i);
    return t02;
  }
  tween._value = value;
  return tween;
}
function attrTween(name, value) {
  var t02, i0;
  function tween() {
    var i = value.apply(this, arguments);
    if (i !== i0) t02 = (i0 = i) && attrInterpolate(name, i);
    return t02;
  }
  tween._value = value;
  return tween;
}
function transition_attrTween(name, value) {
  var key = "attr." + name;
  if (arguments.length < 2) return (key = this.tween(key)) && key._value;
  if (value == null) return this.tween(key, null);
  if (typeof value !== "function") throw new Error();
  var fullname = namespace(name);
  return this.tween(key, (fullname.local ? attrTweenNS : attrTween)(fullname, value));
}
function delayFunction(id2, value) {
  return function() {
    init(this, id2).delay = +value.apply(this, arguments);
  };
}
function delayConstant(id2, value) {
  return value = +value, function() {
    init(this, id2).delay = value;
  };
}
function transition_delay(value) {
  var id2 = this._id;
  return arguments.length ? this.each((typeof value === "function" ? delayFunction : delayConstant)(id2, value)) : get2(this.node(), id2).delay;
}
function durationFunction(id2, value) {
  return function() {
    set2(this, id2).duration = +value.apply(this, arguments);
  };
}
function durationConstant(id2, value) {
  return value = +value, function() {
    set2(this, id2).duration = value;
  };
}
function transition_duration(value) {
  var id2 = this._id;
  return arguments.length ? this.each((typeof value === "function" ? durationFunction : durationConstant)(id2, value)) : get2(this.node(), id2).duration;
}
function easeConstant(id2, value) {
  if (typeof value !== "function") throw new Error();
  return function() {
    set2(this, id2).ease = value;
  };
}
function transition_ease(value) {
  var id2 = this._id;
  return arguments.length ? this.each(easeConstant(id2, value)) : get2(this.node(), id2).ease;
}
function easeVarying(id2, value) {
  return function() {
    var v = value.apply(this, arguments);
    if (typeof v !== "function") throw new Error();
    set2(this, id2).ease = v;
  };
}
function transition_easeVarying(value) {
  if (typeof value !== "function") throw new Error();
  return this.each(easeVarying(this._id, value));
}
function transition_filter(match) {
  if (typeof match !== "function") match = matcher(match);
  for (var groups = this._groups, m = groups.length, subgroups = new Array(m), j = 0; j < m; ++j) {
    for (var group = groups[j], n = group.length, subgroup = subgroups[j] = [], node, i = 0; i < n; ++i) {
      if ((node = group[i]) && match.call(node, node.__data__, i, group)) {
        subgroup.push(node);
      }
    }
  }
  return new Transition(subgroups, this._parents, this._name, this._id);
}
function transition_merge(transition2) {
  if (transition2._id !== this._id) throw new Error();
  for (var groups0 = this._groups, groups1 = transition2._groups, m0 = groups0.length, m1 = groups1.length, m = Math.min(m0, m1), merges = new Array(m0), j = 0; j < m; ++j) {
    for (var group0 = groups0[j], group1 = groups1[j], n = group0.length, merge2 = merges[j] = new Array(n), node, i = 0; i < n; ++i) {
      if (node = group0[i] || group1[i]) {
        merge2[i] = node;
      }
    }
  }
  for (; j < m0; ++j) {
    merges[j] = groups0[j];
  }
  return new Transition(merges, this._parents, this._name, this._id);
}
function start(name) {
  return (name + "").trim().split(/^|\s+/).every(function(t) {
    var i = t.indexOf(".");
    if (i >= 0) t = t.slice(0, i);
    return !t || t === "start";
  });
}
function onFunction(id2, name, listener) {
  var on0, on1, sit = start(name) ? init : set2;
  return function() {
    var schedule2 = sit(this, id2), on = schedule2.on;
    if (on !== on0) (on1 = (on0 = on).copy()).on(name, listener);
    schedule2.on = on1;
  };
}
function transition_on(name, listener) {
  var id2 = this._id;
  return arguments.length < 2 ? get2(this.node(), id2).on.on(name) : this.each(onFunction(id2, name, listener));
}
function removeFunction(id2) {
  return function() {
    var parent = this.parentNode;
    for (var i in this.__transition) if (+i !== id2) return;
    if (parent) parent.removeChild(this);
  };
}
function transition_remove() {
  return this.on("end.remove", removeFunction(this._id));
}
function transition_select(select2) {
  var name = this._name, id2 = this._id;
  if (typeof select2 !== "function") select2 = selector(select2);
  for (var groups = this._groups, m = groups.length, subgroups = new Array(m), j = 0; j < m; ++j) {
    for (var group = groups[j], n = group.length, subgroup = subgroups[j] = new Array(n), node, subnode, i = 0; i < n; ++i) {
      if ((node = group[i]) && (subnode = select2.call(node, node.__data__, i, group))) {
        if ("__data__" in node) subnode.__data__ = node.__data__;
        subgroup[i] = subnode;
        schedule(subgroup[i], name, id2, i, subgroup, get2(node, id2));
      }
    }
  }
  return new Transition(subgroups, this._parents, name, id2);
}
function transition_selectAll(select2) {
  var name = this._name, id2 = this._id;
  if (typeof select2 !== "function") select2 = selectorAll(select2);
  for (var groups = this._groups, m = groups.length, subgroups = [], parents = [], j = 0; j < m; ++j) {
    for (var group = groups[j], n = group.length, node, i = 0; i < n; ++i) {
      if (node = group[i]) {
        for (var children2 = select2.call(node, node.__data__, i, group), child, inherit2 = get2(node, id2), k = 0, l = children2.length; k < l; ++k) {
          if (child = children2[k]) {
            schedule(child, name, id2, k, children2, inherit2);
          }
        }
        subgroups.push(children2);
        parents.push(node);
      }
    }
  }
  return new Transition(subgroups, parents, name, id2);
}
var Selection2 = selection.prototype.constructor;
function transition_selection() {
  return new Selection2(this._groups, this._parents);
}
function styleNull(name, interpolate2) {
  var string00, string10, interpolate0;
  return function() {
    var string0 = styleValue(this, name), string1 = (this.style.removeProperty(name), styleValue(this, name));
    return string0 === string1 ? null : string0 === string00 && string1 === string10 ? interpolate0 : interpolate0 = interpolate2(string00 = string0, string10 = string1);
  };
}
function styleRemove2(name) {
  return function() {
    this.style.removeProperty(name);
  };
}
function styleConstant2(name, interpolate2, value1) {
  var string00, string1 = value1 + "", interpolate0;
  return function() {
    var string0 = styleValue(this, name);
    return string0 === string1 ? null : string0 === string00 ? interpolate0 : interpolate0 = interpolate2(string00 = string0, value1);
  };
}
function styleFunction2(name, interpolate2, value) {
  var string00, string10, interpolate0;
  return function() {
    var string0 = styleValue(this, name), value1 = value(this), string1 = value1 + "";
    if (value1 == null) string1 = value1 = (this.style.removeProperty(name), styleValue(this, name));
    return string0 === string1 ? null : string0 === string00 && string1 === string10 ? interpolate0 : (string10 = string1, interpolate0 = interpolate2(string00 = string0, value1));
  };
}
function styleMaybeRemove(id2, name) {
  var on0, on1, listener0, key = "style." + name, event = "end." + key, remove2;
  return function() {
    var schedule2 = set2(this, id2), on = schedule2.on, listener = schedule2.value[key] == null ? remove2 || (remove2 = styleRemove2(name)) : void 0;
    if (on !== on0 || listener0 !== listener) (on1 = (on0 = on).copy()).on(event, listener0 = listener);
    schedule2.on = on1;
  };
}
function transition_style(name, value, priority) {
  var i = (name += "") === "transform" ? interpolateTransformCss : interpolate;
  return value == null ? this.styleTween(name, styleNull(name, i)).on("end.style." + name, styleRemove2(name)) : typeof value === "function" ? this.styleTween(name, styleFunction2(name, i, tweenValue(this, "style." + name, value))).each(styleMaybeRemove(this._id, name)) : this.styleTween(name, styleConstant2(name, i, value), priority).on("end.style." + name, null);
}
function styleInterpolate(name, i, priority) {
  return function(t) {
    this.style.setProperty(name, i.call(this, t), priority);
  };
}
function styleTween(name, value, priority) {
  var t, i0;
  function tween() {
    var i = value.apply(this, arguments);
    if (i !== i0) t = (i0 = i) && styleInterpolate(name, i, priority);
    return t;
  }
  tween._value = value;
  return tween;
}
function transition_styleTween(name, value, priority) {
  var key = "style." + (name += "");
  if (arguments.length < 2) return (key = this.tween(key)) && key._value;
  if (value == null) return this.tween(key, null);
  if (typeof value !== "function") throw new Error();
  return this.tween(key, styleTween(name, value, priority == null ? "" : priority));
}
function textConstant2(value) {
  return function() {
    this.textContent = value;
  };
}
function textFunction2(value) {
  return function() {
    var value1 = value(this);
    this.textContent = value1 == null ? "" : value1;
  };
}
function transition_text(value) {
  return this.tween("text", typeof value === "function" ? textFunction2(tweenValue(this, "text", value)) : textConstant2(value == null ? "" : value + ""));
}
function textInterpolate(i) {
  return function(t) {
    this.textContent = i.call(this, t);
  };
}
function textTween(value) {
  var t02, i0;
  function tween() {
    var i = value.apply(this, arguments);
    if (i !== i0) t02 = (i0 = i) && textInterpolate(i);
    return t02;
  }
  tween._value = value;
  return tween;
}
function transition_textTween(value) {
  var key = "text";
  if (arguments.length < 1) return (key = this.tween(key)) && key._value;
  if (value == null) return this.tween(key, null);
  if (typeof value !== "function") throw new Error();
  return this.tween(key, textTween(value));
}
function transition_transition() {
  var name = this._name, id0 = this._id, id1 = newId();
  for (var groups = this._groups, m = groups.length, j = 0; j < m; ++j) {
    for (var group = groups[j], n = group.length, node, i = 0; i < n; ++i) {
      if (node = group[i]) {
        var inherit2 = get2(node, id0);
        schedule(node, name, id1, i, group, {
          time: inherit2.time + inherit2.delay + inherit2.duration,
          delay: 0,
          duration: inherit2.duration,
          ease: inherit2.ease
        });
      }
    }
  }
  return new Transition(groups, this._parents, name, id1);
}
function transition_end() {
  var on0, on1, that = this, id2 = that._id, size = that.size();
  return new Promise(function(resolve, reject) {
    var cancel = { value: reject }, end = { value: function() {
      if (--size === 0) resolve();
    } };
    that.each(function() {
      var schedule2 = set2(this, id2), on = schedule2.on;
      if (on !== on0) {
        on1 = (on0 = on).copy();
        on1._.cancel.push(cancel);
        on1._.interrupt.push(cancel);
        on1._.end.push(end);
      }
      schedule2.on = on1;
    });
    if (size === 0) resolve();
  });
}
var id = 0;
function Transition(groups, parents, name, id2) {
  this._groups = groups;
  this._parents = parents;
  this._name = name;
  this._id = id2;
}
function transition(name) {
  return selection().transition(name);
}
function newId() {
  return ++id;
}
var selection_prototype = selection.prototype;
Transition.prototype = transition.prototype = {
  constructor: Transition,
  select: transition_select,
  selectAll: transition_selectAll,
  selectChild: selection_prototype.selectChild,
  selectChildren: selection_prototype.selectChildren,
  filter: transition_filter,
  merge: transition_merge,
  selection: transition_selection,
  transition: transition_transition,
  call: selection_prototype.call,
  nodes: selection_prototype.nodes,
  node: selection_prototype.node,
  size: selection_prototype.size,
  empty: selection_prototype.empty,
  each: selection_prototype.each,
  on: transition_on,
  attr: transition_attr,
  attrTween: transition_attrTween,
  style: transition_style,
  styleTween: transition_styleTween,
  text: transition_text,
  textTween: transition_textTween,
  remove: transition_remove,
  tween: transition_tween,
  delay: transition_delay,
  duration: transition_duration,
  ease: transition_ease,
  easeVarying: transition_easeVarying,
  end: transition_end,
  [Symbol.iterator]: selection_prototype[Symbol.iterator]
};
var defaultTiming = {
  time: null,
  // Set on use.
  delay: 0,
  duration: 250,
  ease: cubicInOut
};
function inherit(node, id2) {
  var timing;
  while (!(timing = node.__transition) || !(timing = timing[id2])) {
    if (!(node = node.parentNode)) {
      throw new Error(`transition ${id2} not found`);
    }
  }
  return timing;
}
function selection_transition(name) {
  var id2, timing;
  if (name instanceof Transition) {
    id2 = name._id, name = name._name;
  } else {
    id2 = newId(), (timing = defaultTiming).time = now(), name = name == null ? null : name + "";
  }
  for (var groups = this._groups, m = groups.length, j = 0; j < m; ++j) {
    for (var group = groups[j], n = group.length, node, i = 0; i < n; ++i) {
      if (node = group[i]) {
        schedule(node, name, id2, i, group, timing || inherit(node, id2));
      }
    }
  }
  return new Transition(groups, this._parents, name, id2);
}
selection.prototype.interrupt = selection_interrupt;
selection.prototype.transition = selection_transition;

// node_modules/d3-brush/dist/d3-brush.mjs
var { abs, max, min } = Math;
function number1(e) {
  return [+e[0], +e[1]];
}
function number2(e) {
  return [number1(e[0]), number1(e[1])];
}
var X = {
  name: "x",
  handles: ["w", "e"].map(type),
  input: function(x, e) {
    return x == null ? null : [[+x[0], e[0][1]], [+x[1], e[1][1]]];
  },
  output: function(xy) {
    return xy && [xy[0][0], xy[1][0]];
  }
};
var Y = {
  name: "y",
  handles: ["n", "s"].map(type),
  input: function(y, e) {
    return y == null ? null : [[e[0][0], +y[0]], [e[1][0], +y[1]]];
  },
  output: function(xy) {
    return xy && [xy[0][1], xy[1][1]];
  }
};
var XY = {
  name: "xy",
  handles: ["n", "w", "e", "s", "nw", "ne", "sw", "se"].map(type),
  input: function(xy) {
    return xy == null ? null : number2(xy);
  },
  output: function(xy) {
    return xy;
  }
};
function type(t) {
  return { type: t };
}

// node_modules/d3-zoom/dist/d3-zoom.mjs
function Transform(k, x, y) {
  this.k = k;
  this.x = x;
  this.y = y;
}
Transform.prototype = {
  constructor: Transform,
  scale: function(k) {
    return k === 1 ? this : new Transform(this.k * k, this.x, this.y);
  },
  translate: function(x, y) {
    return x === 0 & y === 0 ? this : new Transform(this.k, this.x + this.k * x, this.y + this.k * y);
  },
  apply: function(point) {
    return [point[0] * this.k + this.x, point[1] * this.k + this.y];
  },
  applyX: function(x) {
    return x * this.k + this.x;
  },
  applyY: function(y) {
    return y * this.k + this.y;
  },
  invert: function(location) {
    return [(location[0] - this.x) / this.k, (location[1] - this.y) / this.k];
  },
  invertX: function(x) {
    return (x - this.x) / this.k;
  },
  invertY: function(y) {
    return (y - this.y) / this.k;
  },
  rescaleX: function(x) {
    return x.copy().domain(x.range().map(this.invertX, this).map(x.invert, x));
  },
  rescaleY: function(y) {
    return y.copy().domain(y.range().map(this.invertY, this).map(y.invert, y));
  },
  toString: function() {
    return "translate(" + this.x + "," + this.y + ") scale(" + this.k + ")";
  }
};
var identity2 = new Transform(1, 0, 0);
transform.prototype = Transform.prototype;
function transform(node) {
  while (!node.__zoom) if (!(node = node.parentNode)) return identity2;
  return node.__zoom;
}

// ../js/chart.js
var DURATION = 900;
var STAGGER = 30;
var EASES = { smooth: cubicInOut, fall: backOut.overshoot(0.6), pop: backOut.overshoot(1) };
var SHAPE_EASE = cubicInOut;
var nextId2 = 0;
var byKey = (d) => d.key;
var translate = (p) => `translate(${p.x},${p.y})`;
function createChart(svg, view) {
  const root2 = select(svg).attr("viewBox", `0 0 ${view.w} ${view.h}`);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hatch = `hatch-${++nextId2}`;
  const pattern = root2.append("defs").append("pattern").attr("id", hatch).attr("patternUnits", "userSpaceOnUse").attr("width", 8).attr("height", 8).attr("patternTransform", "rotate(45)");
  pattern.append("rect").attr("class", "hatch__bg").attr("width", 8).attr("height", 8);
  pattern.append("line").attr("class", "hatch__line").attr("y2", 8);
  const layer = (name) => root2.append("g").attr("class", `layer layer--${name}`);
  const layers = {
    rects: layer("rects"),
    paths: layer("paths"),
    lines: layer("lines"),
    tokens: layer("tokens"),
    outlines: layer("outlines"),
    locks: layer("locks"),
    texts: layer("texts")
  };
  const positions = /* @__PURE__ */ new Map();
  const origin = (d) => positions.get(d.from) ?? d;
  function render(frame2) {
    const motion = !reduceMotion.matches;
    const duration = motion ? frame2.duration ?? DURATION : 0;
    const t = root2.transition().duration(duration).ease(EASES[frame2.ease ?? "smooth"]);
    const delay = (d) => motion ? (d.order ?? 0) * (frame2.stagger ?? STAGGER) + (d.after ? duration : 0) : 0;
    const fadeOut = (exit) => exit.transition(t).attr("opacity", 0).remove();
    const rects = layers.rects.selectAll("rect").data(frame2.rects, byKey).join(
      (enter) => enter.append("rect").attr("opacity", 0).attr("rx", (d) => d.rx ?? 0).attr("x", (d) => (d.start ?? d).x).attr("y", (d) => (d.start ?? d).y).attr("width", (d) => (d.start ?? d).w).attr("height", (d) => (d.start ?? d).h),
      (update) => update,
      fadeOut
    ).order().attr("class", (d) => `area ${d.cls ?? ""}`);
    rects.transition(t).ease(SHAPE_EASE).delay(delay).attr("opacity", (d) => d.opacity ?? 1).attr("rx", (d) => d.rx ?? 0).attr("x", (d) => d.x).attr("y", (d) => d.y).attr("width", (d) => d.w).attr("height", (d) => d.h);
    rects.filter((d) => d.hatch).interrupt("fill").style("fill", `url(#${hatch})`);
    rects.filter((d) => !d.hatch && !d.fill).interrupt("fill").style("fill", null);
    rects.filter((d) => !d.hatch && d.fill).transition("fill").duration(duration).delay(delay).style("fill", (d) => d.fill);
    const paths = layers.paths.selectAll("path").data(frame2.paths, byKey).join(
      (enter) => enter.append("path").attr("opacity", 0).attr("d", (d) => d.start ?? d.d),
      (update) => update,
      fadeOut
    ).attr("class", (d) => d.cls ?? "");
    paths.transition(t).ease(SHAPE_EASE).delay(delay).attr("opacity", (d) => d.opacity ?? 1).attr("d", (d) => d.d);
    paths.filter((d) => d.hatch).interrupt("fill").style("fill", `url(#${hatch})`);
    paths.filter((d) => !d.hatch && !d.fill).interrupt("fill").style("fill", null);
    paths.filter((d) => !d.hatch && d.fill).transition("fill").duration(duration).delay(delay).style("fill", (d) => d.fill);
    layers.lines.selectAll("line.line").data(frame2.lines, byKey).join(
      (enter) => enter.append("line").attr("opacity", 0).attr("x1", (d) => d.x1).attr("y1", (d) => d.y1).attr("x2", (d) => d.x2).attr("y2", (d) => d.y2),
      (update) => update,
      fadeOut
    ).attr("class", (d) => `line ${d.cls ?? ""}`).attr("pathLength", (d) => d.draw ? 1 : null).style("stroke-width", (d) => d.width ?? null).style("animation-duration", (d) => d.draw ? `${duration}ms` : null).style("animation-delay", (d) => d.draw ? `${delay(d)}ms` : null).transition(t).ease(SHAPE_EASE).delay(delay).attr("opacity", (d) => d.opacity ?? 1).attr("x1", (d) => d.x1).attr("y1", (d) => d.y1).attr("x2", (d) => d.x2).attr("y2", (d) => d.y2);
    const tokenAt = new Map(frame2.tokens.map((d) => [d.key, d]));
    const links = (frame2.links ?? []).filter((l) => tokenAt.has(l.a) && tokenAt.has(l.b));
    const was = (key) => positions.get(key) ?? origin(tokenAt.get(key));
    layers.lines.selectAll("line.link").data(links, byKey).join(
      (enter) => enter.append("line").attr("opacity", 0).attr("x1", (d) => was(d.a).x).attr("y1", (d) => was(d.a).y).attr("x2", (d) => was(d.b).x).attr("y2", (d) => was(d.b).y),
      (update) => update,
      fadeOut
    ).attr("class", (d) => `link ${d.cls ?? ""}`).transition(t).delay((d) => delay(tokenAt.get(d.b))).attr("opacity", 1).attr("x1", (d) => tokenAt.get(d.a).x).attr("y1", (d) => tokenAt.get(d.a).y).attr("x2", (d) => tokenAt.get(d.b).x).attr("y2", (d) => tokenAt.get(d.b).y);
    layers.tokens.selectAll("g.token").data(frame2.tokens, byKey).join(
      (enter) => {
        const g = enter.append("g").attr("opacity", 0).attr("transform", (d) => translate(origin(d)));
        g.append("rect").attr("width", 0).attr("height", 0);
        g.append("text");
        return g;
      },
      (update) => update,
      fadeOut
    ).attr("class", (d) => `token ${d.cls ?? `token--score-${d.score}`}`).call((g) => g.select("text").text((d) => d.text ?? d.score).transition(t).delay(delay).attr("font-size", (d) => d.size * 0.55)).call((g) => g.select("rect").transition(t).delay(delay).attr("x", (d) => -(d.w ?? d.size) / 2).attr("y", (d) => -(d.h ?? d.size) / 2).attr("width", (d) => d.w ?? d.size).attr("height", (d) => d.h ?? d.size).attr("rx", (d) => d.rx ?? (d.round ? d.size / 2 : d.size * 0.14))).call((g) => {
      const rect = g.select("rect");
      rect.filter((d) => !d.fill).interrupt("fill").style("fill", null);
      rect.filter((d) => d.fill).transition("fill").duration(duration).delay(delay).style("fill", (d) => d.fill);
    }).transition(t).delay(delay).attr("opacity", (d) => d.opacity ?? 1).attr("transform", translate);
    layers.outlines.selectAll("path").data(frame2.outlines ?? [], byKey).join(
      (enter) => enter.append("path").attr("opacity", 0).attr("d", (d) => d.d),
      (update) => update,
      fadeOut
    ).attr("class", (d) => d.cls ?? "").attr("d", (d) => d.d).transition().duration(motion ? 300 : 0).delay(delay).attr("opacity", 1);
    const locks = layers.locks.selectAll("g.lock").data(frame2.locks ?? [], byKey).join(
      (enter) => {
        const g = enter.append("g").attr("class", "lock").attr("opacity", 0);
        g.append("rect").attr("class", "lock__veil").attr("x", (d) => d.x).attr("y", (d) => d.y).attr("width", (d) => d.w).attr("height", (d) => d.h);
        const icon = g.append("g").attr("class", "lock__icon").attr("transform", (d) => `translate(${d.x + d.w / 2},${d.y + d.h / 2}) scale(${Math.min(1.3, d.w / 28)})`);
        icon.append("path").attr("class", "lock__shackle").attr("d", "M-5,-1V-6A5,5 0 0 1 5,-6V-1");
        icon.append("rect").attr("x", -8).attr("y", -1).attr("width", 16).attr("height", 12).attr("rx", 2);
        return g;
      },
      (update) => update,
      fadeOut
    );
    locks.transition(t).ease(SHAPE_EASE).delay(delay).attr("opacity", 1);
    locks.select(".lock__veil").transition(t).ease(SHAPE_EASE).delay(delay).attr("x", (d) => d.x).attr("y", (d) => d.y).attr("width", (d) => d.w).attr("height", (d) => d.h);
    locks.select(".lock__icon").transition(t).ease(SHAPE_EASE).delay(delay).attr("transform", (d) => `translate(${d.x + d.w / 2},${d.y + d.h / 2}) scale(${Math.min(1.3, d.w / 28)})`);
    layers.texts.selectAll("text").data(frame2.texts, byKey).join(
      (enter) => enter.append("text").attr("opacity", 0).attr("x", (d) => origin(d).x).attr("y", (d) => origin(d).y).attr("font-size", (d) => d.size ?? 14),
      (update) => update,
      fadeOut
    ).attr("class", (d) => `text ${d.cls ?? ""}`).attr("text-anchor", (d) => d.anchor ?? "start").text((d) => d.text).transition(t).ease(SHAPE_EASE).delay(delay).attr("transform", (d) => d.rotate ? `rotate(${d.rotate},${d.x},${d.y})` : null).attr("opacity", 1).attr("font-size", (d) => d.size ?? 14).attr("x", (d) => d.x).attr("y", (d) => d.y);
    positions.clear();
    for (const d of [...frame2.tokens, ...frame2.texts]) positions.set(d.key, d);
  }
  return { render };
}

// ../js/grading.js
var SCORE_MAX = 5;
var sum = (xs) => xs.reduce((a, b) => a + b, 0);
var mean = (xs) => xs.length ? sum(xs) / xs.length : null;
var format = (value) => value === null ? "\u2013" : value.toFixed(2);
var percent = (weight) => `${Math.round(weight * 100)}%`;
function weightedAverage(parts) {
  const valid = parts.filter((p) => p.value !== null && p.weight > 0);
  const totalWeight = sum(valid.map((p) => p.weight));
  return {
    value: totalWeight ? sum(valid.map((p) => p.value * p.weight)) / totalWeight : null,
    totalWeight
  };
}
function withAverage(group, scores) {
  return { ...group, scores, average: mean(scores.map((s) => s.score)) };
}
function scoresWithSource(course) {
  const typeOf = new Map(course.sessions.map((s) => [s.id, s.type]));
  return course.scores.map((s, order) => ({ ...s, key: s.id, source: typeOf.get(s.session), order }));
}
function assessmentTypeModel(course) {
  const scores = scoresWithSource(course);
  const types = course.assessmentTypes.map((type2) => withAverage(type2, scores.filter((s) => s.source === type2.id)));
  const groups = course.groups.map((group) => {
    const members = types.filter((t) => group.types.includes(t.id));
    return {
      ...group,
      types: members,
      weight: sum(members.map((t) => t.weight)),
      average: weightedAverage(members.map((t) => ({ value: t.average, weight: t.weight }))).value
    };
  });
  const final = weightedAverage(types.map((t) => ({ value: t.average, weight: t.weight })));
  return { scores, types, groups, final: final.value };
}
function expandScores(course) {
  return scoresWithSource(course).flatMap((score) => {
    const { multiplier } = course.assessmentTypes.find((t) => t.id === score.source);
    return Array.from({ length: multiplier }, (_, i) => ({
      ...score,
      key: i === 0 ? score.id : `${score.id}-x${i + 1}`,
      copy: i,
      copyOf: i === 0 ? null : score.id
    }));
  });
}
function coModel(course) {
  const expanded = expandScores(course);
  const outcomes = course.outcomes.map((co) => {
    const scores = expanded.filter((s) => co.los.includes(s.lo));
    const los = co.los.map((lo) => {
      const own = scores.filter((s) => s.lo === lo);
      return { ...withAverage({ id: lo, name: lo }, own), weight: scores.length ? co.weight * own.length / scores.length : 0 };
    });
    return { ...withAverage(co, scores), los };
  });
  const final = weightedAverage(outcomes.map((o) => ({ value: o.average, weight: o.weight })));
  return { expanded, outcomes, final: final.value };
}

// ../js/palette.js
var RUBRIC = ["#676767", "#df2f26", "#f0871e", "#33ab6f", "#0a78bf", "#5b3e97"];
var MIX = 0.32;
var MELLOW_MIX = 0.7;
var SOFT_MIX = 0.5;
var rgb3 = (hex2) => [1, 3, 5].map((i) => parseInt(hex2.slice(i, i + 2), 16));
var withWhite = (mix) => RUBRIC.map(rgb3).map((c) => c.map((x) => x * mix + 255 * (1 - mix)));
var FULL = withWhite(1);
var PASTEL = withWhite(MIX);
var MELLOW = withWhite(MELLOW_MIX);
var SOFT = withWhite(SOFT_MIX);
function blend(colours, value) {
  const v = Math.min(5, Math.max(0, value));
  const lo = Math.floor(v);
  const hi = Math.min(5, lo + 1);
  const t = v - lo;
  const c = colours[lo].map((x, i) => Math.round(x + (colours[hi][i] - x) * t));
  return `rgb(${c.join(",")})`;
}
var pastelFill = (value) => blend(PASTEL, value);
var mellowFill = (value) => blend(MELLOW, value);

// ../js/scenes.js
var VIEW = { w: 640, h: 760 };
var STAGES = ["example", "replicate", "sort", "group", "frame", "subdivide", "fill", "melt1", "melt2", "final"];
var stageIndex = (name) => STAGES.indexOf(name);
var TIMING = {
  replicate: { ease: "pop" },
  sort: { ease: "smooth", duration: 2200, stagger: 70 },
  fill: { ease: "fall", duration: 2200, stagger: 70 }
};
var SANDBOX_TIMING = { ease: "pop", duration: 600, stagger: 0 };
var X0 = 40;
var W = 560;
var AXIS_Y = 150;
var TOKEN = 26;
var BOXES = { y: 112, h: 210 };
var BOXES_BELOW_TIMELINE = { y: 380, h: 200 };
var SMALL = { top: 392, bottom: 744 };
var BIG = { top: 84, bottom: 744 };
var TRY = { view: { w: 640, h: 560 }, area: { x: 10, w: 620, top: -14, bottom: 560 } };
var BIN_HEIGHT = 0.85;
var CUBE_GAP = 0.11;
var BIN_PAD = 8;
var sum2 = (xs) => xs.reduce((a, b) => a + b, 0);
var clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
var averageSize = (weight) => clamp(80 * weight, 14, 80);
var averaged = (average) => average === null ? {} : { fill: pastelFill(average) };
var blank = () => ({ rects: [], paths: [], lines: [], links: [], tokens: [], outlines: [], texts: [], targets: [] });
function merge(...parts) {
  const frame2 = blank();
  for (const part of parts) {
    for (const k of Object.keys(frame2)) frame2[k].push(...part[k] ?? []);
  }
  return frame2;
}
var token = (s, x, y, size, extra = {}) => ({
  key: s.key,
  x,
  y,
  size,
  score: s.score,
  round: true,
  copy: s.copy ?? 0,
  copyOf: s.copyOf,
  from: s.copyOf,
  order: s.order,
  ...extra
});
function tetrisPieces(cells, cell, { gap, rowsUp = false, cube = false, squareCls = (s) => `token--score-${s.score}`, after = false, prefix = "piece" }) {
  const origin = (s) => s.copyOf ?? s.key;
  const count = /* @__PURE__ */ new Map();
  cells.forEach((c) => count.set(origin(c.s), (count.get(origin(c.s)) ?? 0) + 1));
  const at = new Map(cells.map((c) => [`${c.col},${c.row}`, c]));
  const joined = (c, dc, dr) => {
    const other = at.get(`${c.col + dc},${c.row + dr}`);
    return other !== void 0 && origin(other.s) === origin(c.s);
  };
  const up = rowsUp ? 1 : -1;
  const tokens = [];
  const edges = /* @__PURE__ */ new Map();
  cells.forEach((c) => {
    if (!cube && count.get(origin(c.s)) === 1) {
      tokens.push(token(c.s, c.x + cell / 2, c.y + cell / 2, cell - 2 * gap));
      return;
    }
    const left = joined(c, -1, 0);
    const right = joined(c, 1, 0);
    const above = joined(c, 0, up);
    const below = joined(c, 0, -up);
    const x0 = c.x + (left ? 0 : gap);
    const x1 = c.x + cell - (right ? 0 : gap);
    const y0 = c.y + (above ? 0 : gap);
    const y1 = c.y + cell - (below ? 0 : gap);
    tokens.push(token(c.s, (x0 + x1) / 2, (y0 + y1) / 2, cell - 2 * gap, {
      w: x1 - x0,
      h: y1 - y0,
      cls: `${squareCls(c.s)}${cube ? "" : " token--joined"}`,
      round: false
    }));
    if (!cube) return;
    const d = [
      left ? "" : `M${x0},${y0}V${y1}`,
      right ? "" : `M${x1},${y0}V${y1}`,
      above ? "" : `M${x0},${y0}H${x1}`,
      below ? "" : `M${x0},${y1}H${x1}`
    ].join("");
    const key = origin(c.s);
    edges.set(key, { d: (edges.get(key)?.d ?? "") + d, order: c.s.order });
  });
  const outlines = [...edges].map(([key, e]) => ({ key: `${prefix}-${key}`, cls: "piece", d: e.d, order: e.order, after }));
  return { tokens, outlines };
}
var title = (text, view = VIEW) => ({ texts: [{ key: "title", x: view.w / 2, y: 36, text, size: 22, anchor: "middle", cls: "title" }] });
var averageText = (key, value, x, y, weight, cls = "") => ({
  key,
  x,
  y,
  text: format(value),
  size: averageSize(weight),
  anchor: "middle",
  cls: `average ${cls}`
});
function placedAverage(key, value, box, weight, onTone = "", aboveTone = "") {
  const size = Math.min(averageSize(weight), Math.max(14, box.w / 2.6));
  const inside = size <= box.h * 0.8;
  const y = inside ? box.y + box.h / 2 : box.y - size / 2 - 8;
  return { ...averageText(key, value, box.x + box.w / 2, y, weight, inside ? onTone : aboveTone), size };
}
function finalText(value, box, complete) {
  const final = placedAverage("final", value, box, 1);
  return [
    {
      key: "final-lbl",
      x: final.x,
      y: final.y - final.size / 2 - 14,
      text: complete ? "Final grade" : "Present grade",
      size: 16,
      anchor: "middle",
      cls: "label label--strong"
    },
    final
  ];
}
function example(course, scores, multiplied, axisY = AXIS_Y) {
  const f = blank();
  const shown = multiplied ? scores : scores.filter((s) => !s.copyOf);
  const sessions = course.sessions.filter((session) => shown.some((s) => s.session === session.id));
  const spacing = W / Math.max(1, sessions.length);
  f.lines.push({ key: "axis", cls: "axis", x1: X0, y1: axisY, x2: X0 + W, y2: axisY });
  sessions.forEach((session, i) => {
    const x = X0 + spacing * (i + 0.5);
    const isClass = session.type === "class";
    const own = shown.filter((s) => s.session === session.id);
    const originals = own.filter((s) => !s.copyOf);
    const copies = Math.max(...own.map((s) => (s.copy ?? 0) + 1));
    const size = isClass ? clamp((spacing - 6) / copies - 4, 12, TOKEN) : clamp(Math.min(Math.min(spacing * 3, 220) / copies - 4, 170 / originals.length - 6), 12, TOKEN);
    const cell = size + 4;
    const half = copies * cell / 2;
    const cx = clamp(x, X0 + half, X0 + W - half);
    f.lines.push({ key: `stem-${session.id}`, cls: "stem", x1: x, y1: axisY, x2: x, y2: isClass ? axisY - 56 : axisY + 30 });
    originals.forEach((o, r) => {
      const y = isClass ? axisY - 56 - size / 2 : axisY + 34 + size / 2 + r * (size + 6);
      const row = own.filter((s) => s.id === o.id);
      const left = cx - row.length * cell / 2;
      const cells = row.map((s) => ({ s, col: s.copy ?? 0, row: 0, x: left + (s.copy ?? 0) * cell, y: y - cell / 2 }));
      const pieces = tetrisPieces(cells, cell, { gap: 2, prefix: "piece-ex" });
      f.tokens.push(...pieces.tokens);
      f.outlines.push(...pieces.outlines);
    });
  });
  return f;
}
function fitSize(counts, box) {
  for (let size = 24; size > 6; size -= 1) {
    const cell = size + 5;
    const cols = Math.floor((box.w - 10) / cell);
    if (cols >= 1 && counts.every((n) => Math.ceil(n / cols) * cell <= box.h - 10)) return size;
  }
  return 6;
}
function packInto(scores, box, size) {
  const cell = size + 5;
  const cols = Math.max(1, Math.floor((box.w - 10) / cell));
  const left = box.x + (box.w - cols * cell) / 2;
  const cells = scores.map((s, i) => {
    const row = Math.floor(i / cols);
    const col = row % 2 ? cols - 1 - i % cols : i % cols;
    return { s, col, row, x: left + col * cell, y: box.y + 5 + row * cell };
  });
  return tetrisPieces(cells, cell, { gap: 2.5, after: true, prefix: "piece-cat" });
}
function categories(cats, groups, area = BOXES) {
  const f = blank();
  const n = cats.length;
  const boxes = [];
  if (!groups) {
    const gap = 14;
    const w = (W - gap * (n - 1)) / n;
    cats.forEach((c, i) => boxes.push({ c, x: X0 + i * (w + gap), w }));
  } else {
    const inner = 8;
    const between = 28;
    const pad = 10;
    const w = (W - inner * (n - groups.length) - between * (groups.length - 1) - 2 * pad * groups.length) / n;
    let x = X0;
    groups.forEach((g) => {
      const start2 = x;
      x += pad;
      cats.filter((c) => g.members.includes(c.id)).forEach((c) => {
        boxes.push({ c, x, w });
        x += w + inner;
      });
      x += pad - inner;
      f.rects.push({ key: `grp-${g.id}`, cls: "container", x: start2, y: area.y - 34, w: x - start2, h: area.h + 44, rx: 12 });
      f.texts.push({ key: `grp-lbl-${g.id}`, x: (start2 + x) / 2, y: area.y - 46, text: g.name, size: 15, anchor: "middle", cls: "label label--group" });
      x += between;
    });
  }
  const size = fitSize(cats.map((c) => c.scores.length), { w: Math.min(...boxes.map((b) => b.w)), h: area.h });
  boxes.forEach(({ c, x, w }) => {
    const box = { x, y: area.y, w, h: area.h };
    f.rects.push({ key: `cat-${c.id}`, cls: "box", ...box, rx: 8, hatch: !c.scores.length });
    f.texts.push({ key: `cat-lbl-${c.id}`, x: x + w / 2, y: area.y - 12, text: c.name, size: 13, anchor: "middle", cls: "label" });
    const pieces = packInto(c.scores, box, size);
    f.tokens.push(...pieces.tokens);
    f.outlines.push(...pieces.outlines);
  });
  return f;
}
function sortedFromTimeline(timeline, sorted) {
  const was = new Map(timeline.tokens.map((t) => [t.key, t]));
  const copies = groupBy(sorted.tokens.filter((t) => was.has(t.copyOf ?? t.key)), (t) => t.copyOf ?? t.key);
  return merge(sorted, {
    tokens: timeline.tokens.map((t) => ({ ...t, key: `ghost-${t.key}`, from: null, cls: "token--ghost" })),
    lines: [
      ...timeline.lines.map((l) => ({ ...l, cls: `${l.cls} ghost` })),
      ...[...copies].map(([origin, landed]) => ({
        key: `trail-${origin}`,
        cls: "trail",
        draw: true,
        order: landed[0].order,
        width: 1.2 * landed.length,
        x1: was.get(origin).x,
        y1: was.get(origin).y,
        x2: sum2(landed.map((t) => t.x)) / landed.length,
        y2: sum2(landed.map((t) => t.y)) / landed.length
      }))
    ]
  });
}
function groupBy(items, keyOf) {
  const groups = /* @__PURE__ */ new Map();
  for (const item of items) {
    const key = keyOf(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return groups;
}
function sections(box, n, across2, gap = 3) {
  const sw = across2 ? (box.w - gap * (n - 1)) / n : box.w;
  const sh = across2 ? box.h : (box.h - gap * (n - 1)) / n;
  return Array.from({ length: n }, (_, i) => {
    const x = across2 ? box.x + i * (sw + gap) : box.x;
    const y = across2 ? box.y : box.y + i * (sh + gap);
    return { box: { x, y, w: sw, h: sh }, cx: x + sw / 2, cy: y + sh / 2, size: Math.min(sw, sh) };
  });
}
function scoreSections(f, t, tr, across2 = true) {
  const body = { x: tr.x + 6, y: tr.y + 22, w: tr.w - 12, h: Math.max(4, tr.h - 28) };
  sections(body, t.scores.length, across2).forEach((sec, i) => {
    const s = t.scores[i];
    f.rects.push({ key: `sec-${s.key}`, cls: `section pastel--${s.score}`, ...sec.box, order: s.order });
    f.tokens.push(token(s, sec.cx, sec.cy, clamp(sec.size * 0.6, 10, 40), { cls: "token--bare", round: false }));
  });
}
function atGrade(result, stage, area, complete) {
  const L = stageIndex(stage);
  const f = blank();
  if (L < stageIndex("frame")) return f;
  const H = area.bottom - area.top;
  const total = sum2(result.types.map((t) => t.weight)) || 1;
  const counted = sum2(result.types.filter((t) => t.scores.length).map((t) => t.weight));
  const whole = { x: X0, y: area.top, w: W, h: H * counted / total };
  const merged = L >= stageIndex("melt2");
  const isFinal = L >= stageIndex("final");
  let x = X0;
  result.groups.forEach((g, gi) => {
    const gr = { x, y: area.top, w: W * g.weight / total, h: H };
    x += gr.w;
    if (gr.w <= 0) return;
    const onTone = gi % 2 ? "on-dark" : "";
    const inner = { x: gr.x + 6, y: gr.y + 32, w: gr.w - 12, h: gr.h - 38 };
    let y = inner.y;
    const rows = g.types.map((t) => {
      const tr = { x: inner.x, y, w: inner.w, h: (inner.h - 4 * (g.types.length - 1)) * t.weight / (g.weight || 1) };
      y += tr.h + 4;
      return { t, tr };
    });
    const across2 = inner.w >= inner.h / g.types.length;
    const scored = rows.filter((r) => r.t.scores.length);
    const groupCounted = sum2(scored.map((r) => r.t.weight));
    const kept = { ...inner, h: scored.length ? sum2(scored.map((r) => r.tr.h)) + 4 * (scored.length - 1) : 0 };
    const box = merged ? { ...gr, h: scored.length ? kept.h + 38 : 0 } : gr;
    if (isFinal) {
      f.rects.push({ key: `g-${g.id}`, cls: "area--whole", ...whole, ...averaged(result.final) });
      return;
    }
    f.rects.push({ key: `g-${g.id}`, cls: `area--${gi % 2}`, ...box, opacity: box.h ? 1 : 0 });
    if (box.h) {
      f.texts.push({ key: `g-lbl-${g.id}`, x: gr.x + 10, y: gr.y + 20, text: `${g.name} \xB7 ${percent(merged ? groupCounted : g.weight)}`, size: 13, cls: `label label--strong ${onTone}` });
    }
    if (L < stageIndex("subdivide")) return;
    rows.forEach(({ t, tr }) => {
      if (merged) {
        f.rects.push(t.scores.length ? { key: `t-${t.id}`, cls: "cell", rx: 4, ...kept, ...averaged(g.average) } : { key: `t-${t.id}`, cls: "cell", rx: 4, ...tr, h: 0, opacity: 0, hatch: true });
        return;
      }
      const isAveraged = L === stageIndex("melt1");
      f.rects.push({ key: `t-${t.id}`, cls: "cell", rx: 4, ...tr, hatch: !t.scores.length, ...isAveraged ? averaged(t.average) : {} });
      f.targets.push({ kind: "type", id: t.id, ...tr });
      if (g.types.length > 1) {
        f.texts.push({ key: `t-lbl-${t.id}`, x: tr.x + 8, y: tr.y + 12, text: `${t.shortName} \xB7 ${percent(t.weight)}`, size: 11, cls: "label label--small" });
      }
      if (L === stageIndex("fill")) scoreSections(f, t, tr, across2);
      if (isAveraged && t.average !== null) {
        f.texts.push(placedAverage(`avg-${t.id}`, t.average, tr, t.weight));
      }
    });
    if (merged && g.average !== null) {
      f.texts.push(placedAverage(`gavg-${g.id}`, g.average, kept, groupCounted));
    }
  });
  if (isFinal && result.final !== null) f.texts.push(...finalText(result.final, whole, complete));
  return f;
}
function loAreas(b, size) {
  const n = b.co.los.length;
  const cols = Math.floor((b.w - 2 * BIN_PAD) / size);
  const left = b.x + (b.w - cols * size) / 2;
  let col = 0;
  return b.co.los.map((lo, k) => {
    const own = Math.floor(cols / n) + (k < cols % n ? 1 : 0);
    const area = { lo, cols: own, x: left + col * size, w: own * size };
    col += own;
    return area;
  });
}
function cubeSize(bins, maxH) {
  for (let size = 72; size > 8; size -= 1) {
    const fits = bins.every((b) => Math.floor((b.w - 2 * BIN_PAD) / size) >= b.co.los.length && loAreas(b, size).every((a) => Math.ceil(a.lo.scores.length / a.cols) * size <= maxH));
    if (fits) return size;
  }
  return 8;
}
function stack(scores, x, cols, size, base) {
  return scores.map((s, i) => {
    const row = Math.floor(i / cols);
    const col = row % 2 ? cols - 1 - i % cols : i % cols;
    return { s, col, row, x: x + col * size, y: base - 3 - (row + 1) * size };
  });
}
var binPath = (x, top, w, bottom) => `M${x},${top}V${bottom}H${x + w}V${top}`;
function coGrade(result, stage, area, loShort, complete, fixedBins = false) {
  const L = stageIndex(stage);
  const f = blank();
  if (L < stageIndex("frame")) return f;
  const base = area.bottom - 30;
  const maxH = base - area.top;
  const total = sum2(result.outcomes.map((o) => o.weight)) || 1;
  const gap = 14;
  const headroom = 44;
  let x = X0;
  const bins = result.outcomes.map((co) => {
    const w = W * co.weight / total;
    const bin = { co, x: x + gap / 2, w: w - gap };
    x += w;
    return bin;
  }).filter((b) => b.w > 0);
  if (!bins.length) return f;
  const size = cubeSize(bins, (fixedBins ? maxH * BIN_HEIGHT : maxH) - headroom);
  bins.forEach((b) => {
    b.subs = loAreas(b, size);
    b.subs.forEach((sub) => {
      sub.cells = stack(sub.lo.scores, sub.x, sub.cols, size, base);
    });
    b.cells = b.subs.flatMap((sub) => sub.cells);
    const cols = sum2(b.subs.map((sub) => sub.cols));
    b.pile = stack(b.cells.map((c) => c.s), b.subs[0].x, cols, size, base);
  });
  const tallest = Math.max(...bins.flatMap((b) => b.subs.map((sub) => Math.ceil(sub.lo.scores.length / sub.cols) * size)));
  const binH = fixedBins ? maxH * BIN_HEIGHT : Math.max(maxH * BIN_HEIGHT, tallest + headroom);
  bins.forEach((b) => {
    b.h = binH;
    b.wall = binH - 26;
  });
  const isFinal = L >= stageIndex("final");
  const scoredBins = bins.filter((b) => b.co.scores.length);
  const whole = scoredBins.length && {
    x: scoredBins[0].x,
    w: sum2(scoredBins.map((b) => b.w)) + gap * (scoredBins.length - 1),
    h: binH
  };
  bins.forEach((b, i) => {
    if (isFinal && !b.co.scores.length) return;
    const onTone = i % 2 && !isFinal ? "on-dark" : "";
    const h = isFinal ? whole.h : b.h;
    const box = isFinal ? { x: whole.x, w: whole.w } : { x: b.x, w: b.w };
    const top = base - h;
    const tone = isFinal ? averaged(result.final) : {};
    f.rects.push({ key: `bin-${b.co.id}`, cls: isFinal ? "area--whole" : `area--${i % 2}`, x: box.x, y: top, w: box.w, h, hatch: !isFinal && !b.co.scores.length, ...tone });
    f.paths.push({ key: `binline-${b.co.id}`, cls: "bin", d: binPath(box.x, top - 18, box.w, base) });
    if (isFinal) return;
    f.texts.push({ key: `bin-lbl-${b.co.id}`, x: b.x + b.w / 2, y: base + 34, text: `${b.co.name} \xB7 ${percent(b.co.weight)}`, size: 13, anchor: "middle", cls: "label label--strong" });
    if (L >= stageIndex("subdivide") && L <= stageIndex("fill")) {
      b.subs.forEach((sub) => {
        const { lo } = sub;
        const subTop = base - b.wall;
        f.texts.push({ key: `lo-lbl-${lo.id}`, x: sub.x + sub.w / 2, y: base + 16, text: loShort[lo.id] ?? lo.name, size: clamp(sub.w / 6, 9, 12), anchor: "middle", cls: "label label--small" });
        f.targets.push({ kind: "lo", id: lo.id, x: sub.x, y: subTop, w: sub.w, h: b.wall });
        if (L === stageIndex("fill")) {
          const pieces = tetrisPieces(sub.cells, size, {
            gap: size * CUBE_GAP,
            rowsUp: true,
            cube: true,
            squareCls: (s) => `token--cube pastel--${s.score}`,
            after: true,
            prefix: "piece-grade"
          });
          f.tokens.push(...pieces.tokens);
        }
      });
    }
    if ((L === stageIndex("melt1") || L === stageIndex("melt2")) && b.co.average !== null) {
      const settled = L === stageIndex("melt2");
      const rect = { x: b.x + 4, y: top + 4, w: b.w - 8, h: h - 7 };
      const strip = rect.w / b.pile.length;
      b.pile.forEach((c, k) => {
        const shape = settled ? { x: rect.x + k * strip, y: rect.y, w: Math.min(strip + 1, rect.x + rect.w - (rect.x + k * strip)), h: rect.h } : { x: c.x, y: c.y, w: size + 1, h: size + 1 };
        f.rects.push({ key: `melt-${c.s.key}`, cls: "cell melt", ...shape, ...averaged(b.co.average) });
      });
      const xs = b.pile.map((c) => c.x);
      const ys = b.pile.map((c) => c.y);
      const footprint = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) + size - Math.min(...xs), h: Math.max(...ys) + size - Math.min(...ys) };
      f.texts.push(placedAverage(`coavg-${b.co.id}`, b.co.average, settled ? rect : { ...footprint, h: 0 }, b.co.weight, "", onTone));
    }
  });
  if (isFinal && whole && result.final !== null) {
    f.texts.push(...finalText(result.final, { x: whole.x, y: base - whole.h, w: whole.w, h: whole.h }, complete));
  }
  return f;
}
var SIZED_STAGES = ["example", "replicate", "frame", "cut", "fill", "melt", "final"];
var sizedIndex = (name) => SIZED_STAGES.indexOf(name);
var SIZED_TIMING = {
  replicate: { ease: "pop" },
  fill: { ease: "smooth", duration: 1400, stagger: 40 },
  melt: { ease: "smooth", duration: 1600, stagger: 0 }
};
var SIZED_AXIS = 132;
var LABELS = { above: 28, below: 44 };
var ASPECT = W / (744 - LABELS.below - (184 + LABELS.above));
var UNLABELLED_FLOOR = 2;
TRY.span = { top: TRY.area.top + LABELS.above, base: TRY.area.bottom - UNLABELLED_FLOOR };
var ALONE = { x: 20, w: 600, top: 64, bottom: 664 };
var TALL = { view: VIEW, alone: ALONE };
var spanOf = ({ alone }) => ({ x: alone.x, w: alone.w, top: alone.top + LABELS.above - 12, base: alone.bottom - UNLABELLED_FLOOR });
var ALONE_SPAN = spanOf(TALL);
function sizedArea(top, bottom = 744) {
  const w = Math.min(W, (bottom - LABELS.below - (top + LABELS.above)) * ASPECT);
  return { x: X0 + (W - w) / 2, w, top, bottom };
}
var BENEATH_TIMELINE = sizedArea(372);
var FULL_SIZE = sizedArea(184);
var CALC_Y = { beneathTimeline: 318, fullSize: 132 };
var BIN_GAP = 10;
var WALL = 1.5;
function binSpace(area, below = LABELS.below) {
  return { base: area.bottom - below, top: area.top + LABELS.above };
}
function across(items, x, scale, gap) {
  let at = x;
  return items.map((item) => {
    const w = scale * item.weight;
    const box = { x: at + gap / 2, w: Math.max(0, w - gap) };
    at += w;
    return { item, box };
  });
}
function bandsOf(entries) {
  const bands = /* @__PURE__ */ new Map();
  entries.filter(Boolean).forEach((s) => {
    const key = s.copyOf ?? s.key;
    if (bands.has(key)) bands.get(key).count++;
    else bands.set(key, { key, score: s.score, order: s.order, count: 1 });
  });
  return [...bands.values()].sort((a, b) => a.order - b.order);
}
function stackOf(entries, box, top, base, fill = null) {
  const bands = bandsOf(entries);
  const unit = (base - top) / Math.max(1, sum2(bands.map((b) => b.count)));
  let y = base;
  return bands.map((b) => {
    const h = b.count * unit;
    y -= h;
    return {
      // Melted, a hair taller and wider than its band, so neighbours overlap and no seam shows between them.
      key: b.key,
      x: box.x + box.w / 2,
      y: y + h / 2,
      w: box.w + (fill ? 0.6 : 0),
      h: h + (fill ? 0.6 : 0),
      size: Math.min(box.w, 30),
      score: b.score,
      count: b.count,
      order: b.order,
      round: false,
      rx: 0,
      text: "",
      cls: `token--band mellow--${b.score}${fill ? " token--melted" : ""}`,
      fill
    };
  });
}
function openBin(f, key, box, top, base, { cls = "area--open", hatch = false } = {}) {
  f.rects.push({ key, cls, x: box.x, y: top, w: box.w, h: base - top, hatch });
  f.paths.push({ key: `${key}-walls`, cls: "bin", d: binPath(box.x, top - 12, box.w, base) });
}
var multiplierLabels = (bands) => bands.filter((b) => b.count > 1).map((b) => ({
  key: `mult-${b.key}`,
  x: b.x,
  y: b.y,
  text: `${b.count}\xD7`,
  size: clamp(Math.min(b.w / 3, b.h), 8, 13),
  anchor: "middle",
  cls: "label label--strong grow-badge",
  order: b.order
}));
function sizedBins(cats, final, stage, area, complete, { keepEmpty = false, kind, multipliers = false, labels = true, running = false }) {
  const L = sizedIndex(stage);
  const f = blank();
  if (L < sizedIndex("frame")) return f;
  const { base, top } = binSpace(area, labels ? LABELS.below : UNLABELLED_FLOOR);
  const x = area.x ?? X0;
  const w = area.w ?? W;
  const total = sum2(cats.map((c) => c.weight)) || 1;
  const isFinal = L >= sizedIndex("final");
  const kept = !keepEmpty && L >= sizedIndex("cut") ? cats.filter((c) => c.average !== null) : cats;
  const keptW = w * sum2(kept.map((c) => c.weight)) / total;
  const placed = across(kept, x + (w - keptW) / 2, w / total, isFinal ? 0 : BIN_GAP);
  if (!placed.length) return f;
  if (isFinal) {
    const box = { x: placed[0].box.x, w: sum2(placed.map((p) => p.box.w)) };
    f.paths.push({ key: "whole-area", cls: "bin", d: `M${box.x},${top}H${box.x + box.w}V${base}H${box.x}Z` });
    if (final !== null) {
      placed.forEach(({ item: c, box: b }, i) => {
        const inner = { x: b.x + (i ? 0 : WALL), w: b.w - (i ? 0 : WALL) - (i === placed.length - 1 ? WALL : 0) };
        f.tokens.push(...stackOf(c.entries, inner, top + WALL, base - WALL, mellowFill(final)));
      });
      f.texts.push(...finalText(final, { x: box.x, w: box.w, y: top, h: base - top }, complete).map((t) => ({ ...t, after: true })));
      f.texts.at(-1).cls += " on-fill";
    }
    return f;
  }
  placed.forEach(({ item: c, box }) => {
    const melted = L >= sizedIndex("melt") && c.average !== null;
    openBin(f, `bin-${c.id}`, box, top, base, { hatch: c.average === null });
    if (labels) f.texts.push({
      key: `bin-lbl-${c.id}`,
      x: box.x + box.w / 2,
      y: base + (c.spans ? 34 : 18),
      text: `${c.name} \xB7 ${percent(c.weight)}`,
      size: clamp(box.w / 7, 9, 13),
      anchor: "middle",
      cls: "label label--strong"
    });
    if (L <= sizedIndex("fill")) {
      const slot = box.w / Math.max(1, sum2((c.spans ?? []).map((sp) => sp.count)));
      let at = box.x;
      (c.spans ?? []).forEach((span) => {
        const run = { x: at, w: span.count * slot };
        at += run.w;
        if (labels) f.texts.push({ key: `lo-lbl-${span.id}`, x: run.x + run.w / 2, y: base + 16, text: span.name, size: clamp(run.w / 6, 9, 12), anchor: "middle", cls: "label label--small" });
        f.targets.push({ kind, id: span.id, x: run.x, y: top, w: run.w, h: base - top });
      });
      if (!c.spans) f.targets.push({ kind, id: c.id, x: box.x, y: top, w: box.w, h: base - top });
    }
    if (L === sizedIndex("fill") || melted) {
      const bands = stackOf(c.entries, { x: box.x + WALL, w: box.w - 2 * WALL }, top, base - WALL, melted ? mellowFill(c.average) : null);
      f.tokens.push(...bands);
      if (multipliers && !melted) f.texts.push(...multiplierLabels(bands));
    }
    if (melted) {
      const size = Math.min(averageSize(c.weight), Math.max(14, box.w / 2.4));
      f.texts.push({ ...averageText(`avg-${c.id}`, c.average, box.x + box.w / 2, (top + base) / 2, c.weight, "on-fill"), size, after: true });
    }
    if (running && L === sizedIndex("fill") && c.average !== null) {
      f.texts.push({ key: `run-lbl-${c.id}`, x: box.x + box.w / 2, y: top - 24, text: format(c.average), size: clamp(box.w / 5, 11, 16), anchor: "middle", cls: "label label--strong" });
    }
  });
  return f;
}
var CALC_SIZE = 20;
var BRACKET_TALL = 2.2;
var charWidth = (ch) => ({ "(": 0.34, ")": 0.34, ".": 0.28 })[ch] ?? 0.58;
var textWidth = (text) => [...text].reduce((w, ch) => w + charWidth(ch), 0);
var decimal = (w) => String(Number(w.toFixed(2)));
function calculation(cats, final, stage, y) {
  const L = sizedIndex(stage);
  const result = { frame: blank(), numbers: /* @__PURE__ */ new Map(), terms: /* @__PURE__ */ new Map() };
  const kept = L >= sizedIndex("cut") ? cats.filter((c) => c.average !== null) : cats;
  if (L < sizedIndex("frame") || !kept.length) return result;
  const show = L >= sizedIndex("melt") ? "averages" : L === sizedIndex("fill") ? "scores" : "empty";
  const total = sum2(kept.map((c) => c.weight));
  const divided = Math.abs(total - 1) > 5e-3;
  const pieces = [];
  const bars = [];
  const spans = [];
  let at = 0;
  const put = (key, text, { row = "mid", scale = 1, pad = 0.12, order = 0 } = {}) => {
    const w = textWidth(text) * scale;
    pieces.push({ key, text, at: at + pad + w / 2, row, scale, order });
    at += w + 2 * pad;
  };
  kept.forEach((c, i) => {
    if (i) put(`calc-op-${c.id}`, "+", { pad: 0.35 });
    const start2 = at;
    put(`calc-w-${c.id}`, decimal(c.weight));
    const bracket = show === "scores" ? BRACKET_TALL : 1;
    put(`calc-open-${c.id}`, "(", { pad: 0.04, scale: bracket });
    const scores = c.entries.filter(Boolean);
    if (show === "empty") {
      at += 2;
    } else if (show === "averages") {
      put(`calc-in-${c.id}`, format(c.average));
    } else {
      const left = at;
      scores.forEach((sc, j) => {
        put(`calc-num-${sc.key}`, String(sc.score), { row: "num", scale: 0.8, pad: 0.02, order: sc.order });
        if (j < scores.length - 1) put(`calc-plus-${sc.key}`, "+", { row: "num", scale: 0.8, pad: 0.04, order: sc.order });
      });
      pieces.push({ key: `calc-den-${c.id}`, text: String(scores.length), at: (left + at) / 2, row: "den", scale: 0.8, order: 0 });
      bars.push({ key: `calc-bar-${c.id}`, from: left, to: at });
    }
    put(`calc-close-${c.id}`, ")", { pad: 0.04, scale: bracket });
    spans.push({ id: c.id, from: start2, to: at, deep: show === "scores" });
  });
  const sumEnd = at;
  put("calc-eq", "=", { pad: 0.4 });
  const done = L >= sizedIndex("final") && final !== null;
  if (done) put("calc-result", format(final));
  else at += 2;
  const size = Math.min(CALC_SIZE, W / at);
  const x0 = VIEW.w / 2 - at * size / 2;
  const X2 = (em) => x0 + em * size;
  const rowY = { mid: y, num: y - 0.62 * size, den: y + 0.62 * size };
  const f = result.frame;
  pieces.forEach((p) => {
    const strong = p.key === "calc-result" ? " calc-text--result" : "";
    f.texts.push({ key: p.key, x: X2(p.at), y: rowY[p.row], text: p.text, size: size * p.scale, anchor: "middle", cls: `calc-text${strong}`, order: p.order });
    if (p.row === "num") result.numbers.set(p.key.replace("calc-num-", ""), { x: X2(p.at), y: rowY.num - 0.5 * size, order: p.order });
  });
  bars.forEach((b) => f.lines.push({ key: b.key, cls: "calc-bar", x1: X2(b.from), y1: y, x2: X2(b.to), y2: y }));
  if (divided) {
    f.lines.push({ key: "calc-outer-bar", cls: "calc-bar", x1: X2(0), y1: y + 1.35 * size, x2: X2(sumEnd), y2: y + 1.35 * size });
    f.texts.push({ key: "calc-outer-den", x: X2(sumEnd / 2), y: y + 2 * size, text: decimal(total), size, anchor: "middle", cls: "calc-text" });
  }
  spans.forEach((sp) => result.terms.set(sp.id, { x: X2((sp.from + sp.to) / 2), y: y + (sp.deep ? 1.05 : 0.6) * size }));
  return result;
}
function onTimeline(frame2) {
  const key = (k) => k && `tl-${k}`;
  return { ...frame2, tokens: frame2.tokens.map((t) => ({ ...t, key: key(t.key), from: key(t.from) })) };
}
function scrolledAway(frame2, dy = -240) {
  return {
    ...frame2,
    tokens: frame2.tokens.map((t) => ({ ...t, y: t.y + dy, opacity: 0 })),
    lines: frame2.lines.map((l) => ({ ...l, y1: l.y1 + dy, y2: l.y2 + dy, opacity: 0 }))
  };
}
function sizedDemo(stage, name, ex, bins, cats, final) {
  const L = sizedIndex(stage);
  if (L >= sizedIndex("melt")) {
    const away = L === sizedIndex("melt") ? scrolledAway(onTimeline(ex(true, SIZED_AXIS))) : {};
    const calc2 = calculation(cats, final, stage, CALC_Y.fullSize);
    return { ...merge(title(name), away, bins(stage, FULL_SIZE, {}), calc2.frame), ...SIZED_TIMING[stage] };
  }
  const timeline = onTimeline(ex(L >= sizedIndex("replicate"), SIZED_AXIS));
  const diagram = bins(stage, BENEATH_TIMELINE, { multipliers: true });
  const calc = calculation(cats, final, stage, CALC_Y.beneathTimeline);
  const lines = [];
  if (L === sizedIndex("fill")) {
    const at = new Map(timeline.tokens.map((t) => [t.key, t]));
    calc.numbers.forEach((n, key) => {
      const t = at.get(`tl-${key}`);
      if (t) lines.push({ key: `trail-${key}`, cls: "trail", draw: true, order: n.order, x1: t.x, y1: t.y, x2: n.x, y2: n.y });
    });
    calc.terms.forEach((term, id2) => {
      const bin = diagram.rects.find((r) => r.key === `bin-${id2}`);
      if (bin) lines.push({ key: `binline-${id2}`, cls: "trail", draw: true, after: true, x1: bin.x + bin.w / 2, y1: bin.y - 12, x2: term.x, y2: term.y });
    });
  }
  const stagger = Math.min(160, 2800 / Math.max(1, calc.numbers.size));
  return { ...merge(title(name), timeline, calc.frame, diagram, { lines }), ...SIZED_TIMING[stage], ...L === sizedIndex("fill") ? { stagger } : {} };
}
var isComplete = (course) => course.sessions.every((session) => course.scores.some((s) => s.session === session.id));
function build(stage, { name, example: ex, cats, groups, grade, sizedCats, kind, final, complete }, { sandbox = false, area = TRY.area, sized = false, alone = false, layout = TALL, running = false } = {}) {
  const bins = (at, area2, opts) => sizedBins(sizedCats, final, at, area2, complete, { ...opts, kind });
  if (sandbox) return { ...bins(["melt", "final"].includes(stage) ? stage : "fill", area, { keepEmpty: true, labels: false }), ...SANDBOX_TIMING };
  if (sized && alone) return { ...merge(title(name, layout.view), bins(stage, layout.alone, { keepEmpty: true, labels: false, running })), ...SIZED_TIMING[stage] };
  if (sized) return sizedDemo(stage, name, ex, bins, sizedCats, final);
  const L = stageIndex(stage);
  let body;
  if (L <= stageIndex("replicate")) body = ex(L === stageIndex("replicate"));
  else if (L === stageIndex("sort")) body = sortedFromTimeline(ex(true), categories(cats, null, BOXES_BELOW_TIMELINE));
  else if (L <= stageIndex("subdivide")) body = merge(categories(cats, groups), grade(stage, SMALL));
  else body = grade(stage, BIG);
  return { ...merge(title(name), body), ...TIMING[stage] };
}
function assessmentTypeFrame(course, stage, options = {}) {
  const result = assessmentTypeModel(course);
  const complete = isComplete(course);
  return build(stage, {
    name: "Assessment Type Model",
    // Scores are never copied in this model, so the "replicate" stage looks like the example.
    example: (_, axisY) => example(course, result.scores, false, axisY),
    cats: result.types.map((t) => ({ id: t.id, name: t.shortName, scores: t.scores })),
    groups: result.groups.map((g) => ({ id: g.id, name: g.name, members: g.types.map((t) => t.id) })),
    grade: (at, area) => atGrade(result, at, area, complete),
    sizedCats: result.types.map((t) => ({ id: t.id, name: t.shortName, weight: t.weight, average: t.average, entries: t.scores })),
    kind: "type",
    final: result.final,
    complete
  }, options);
}
function coFrame(course, stage, options = {}) {
  const result = coModel(course);
  const complete = isComplete(course);
  const ordered = (scores) => [...scores].sort((a, b) => a.order - b.order || a.copy - b.copy);
  return build(stage, {
    name: "CO Model",
    example: (multiplied, axisY) => example(course, result.expanded, multiplied, axisY),
    cats: result.outcomes.flatMap((co) => co.los.map((lo) => ({ id: lo.id, name: lo.name, scores: ordered(lo.scores) }))),
    groups: result.outcomes.map((co) => ({ id: co.id, name: co.name, members: co.los.map((lo) => lo.id) })),
    grade: (at, area) => coGrade(result, at, area, course.loShort, complete, options.fixedBins),
    // An LO without scores keeps one empty slot, so it can still be named and dropped into.
    sizedCats: result.outcomes.map((co) => ({
      id: co.id,
      name: co.name,
      weight: co.weight,
      average: co.average,
      entries: co.los.flatMap((lo) => lo.scores.length ? lo.scores : [null]),
      spans: co.los.map((lo) => ({ id: lo.id, name: course.loShort[lo.id] ?? lo.name, count: Math.max(1, lo.scores.length) }))
    })),
    kind: "lo",
    final: result.final,
    complete
  }, options);
}

// ../js/variants.js
var VARIANT_VIEW = { w: 640, h: 520 };
var LEVELS = [0, 1, 2, 3, 4, 5];
var NAMES = { at: "Assessment Type Model", co: "CO Model" };
var sum3 = (xs) => xs.reduce((a, b) => a + b, 0);
var clamp2 = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
var blank2 = () => ({ rects: [], paths: [], lines: [], links: [], tokens: [], outlines: [], texts: [] });
var title2 = (model) => ({ key: "title", x: VARIANT_VIEW.w / 2, y: 36, text: NAMES[model], size: 22, anchor: "middle", cls: "title" });
var averageSize2 = (share2) => clamp2(64 * share2, 14, 56);
var label = (key, x, y, text, size = 13, extra = {}) => ({ key, x, y, text, size, anchor: "middle", cls: "label label--strong", ...extra });
var byArrival = (a, b) => a.order - b.order || (a.copy ?? 0) - (b.copy ?? 0);
var growBadge = (key, x, y, times, cls = "label label--strong") => ({ key: `grow-${key}`, x, y, text: `${times}\xD7`, size: 16, anchor: "middle", cls: `${cls} grow-badge` });
var light = (theme) => theme === "light";
var scoreClass = (score, theme) => light(theme) ? `mellow--${score}` : `pastel--${score}`;
var scoreFill = (value, theme) => light(theme) ? mellowFill(value) : pastelFill(value);
var onFill = (theme) => light(theme) ? "average on-fill" : "average";
function categoriesOf(model, course) {
  if (model === "at") {
    const r2 = assessmentTypeModel(course);
    return { cats: r2.types.map((t) => ({ id: t.id, name: t.shortName, weight: t.weight, average: t.average, scores: t.scores })), final: r2.final };
  }
  const r = coModel(course);
  return {
    cats: r.outcomes.map((co) => ({ id: co.id, name: co.name, weight: co.weight, average: co.average, scores: co.los.flatMap((lo) => lo.scores).sort(byArrival) })),
    final: r.final
  };
}
function originsOf(model, course) {
  return model === "at" ? course.outcomes.flatMap((o) => o.los).map((lo) => ({ id: lo, name: course.loShort[lo] ?? lo })) : course.assessmentTypes.map((t) => ({ id: t.id, name: t.shortName }));
}
var originId = (model, s) => model === "at" ? s.lo : s.source;
function contributions(model, course) {
  const { cats } = categoriesOf(model, course);
  const scored = sum3(cats.filter((c) => c.scores.length).map((c) => c.weight)) || 1;
  const index = originIndex(model, course);
  const origins = originsOf(model, course).map((o) => ({ ...o, share: 0, applications: [] }));
  const byKey2 = /* @__PURE__ */ new Map();
  cats.forEach((c) => c.scores.forEach((s) => {
    const each = c.weight / scored / c.scores.length;
    const key = s.copyOf ?? s.key;
    const origin = origins[index.get(originId(model, s))];
    origin.share += each;
    if (byKey2.has(key)) byKey2.get(key).share += each;
    else {
      const application = { key, share: each, order: s.order, score: s.score };
      byKey2.set(key, application);
      origin.applications.push(application);
    }
  }));
  origins.forEach((o) => {
    o.applications.sort((a, b) => a.order - b.order);
    o.average = o.applications.length ? sum3(o.applications.map((a) => a.score)) / o.applications.length : null;
  });
  return origins;
}
var originIndex = (model, course) => new Map(originsOf(model, course).map((o, i) => [o.id, i]));
var originClass = (model, i) => `origin-${model}--${i} from-${i}`;
function colourOf(model, colouring, theme, score, i) {
  if (colouring === "origin") return originClass(model, i);
  return colouring === "hover" ? `${scoreClass(score, theme)} from-${i}` : scoreClass(score, theme);
}
function shares(cats) {
  const total = sum3(cats.map((c) => c.weight)) || 1;
  const scored = sum3(cats.filter((c) => c.scores.length).map((c) => c.weight)) || 1;
  return { total, scored };
}
function openBin2(f, key, box, top, base, empty2) {
  f.rects.push({ key, cls: "area--1 bin-area", x: box.x, y: top, w: box.w, h: base - top, hatch: empty2 });
  f.paths.push({ key: `${key}-walls`, cls: "bin", d: `M${box.x},${top - 10}V${base}H${box.x + box.w}V${top - 10}` });
}
function wholeArea(f, area) {
  f.paths.push({ key: "whole-area", cls: "bin", d: `M${area.x},${area.top}H${area.x + area.w}V${area.base}H${area.x}Z` });
}
function acrossByWeight(cats, area, gap = 14) {
  const { total } = shares(cats);
  let at = area.x;
  return cats.map((c) => {
    const w = area.w * c.weight / total;
    const box = { x: at + gap / 2, w: w - gap };
    at += w;
    return { c, box, inner: { x: box.x + 4, w: box.w - 8 } };
  });
}
var gradeIn = (key, value, box, size, cls) => label(key, box.x + box.w / 2, box.y + box.h / 2, format(value), size, { cls, after: true });
var HIST = { x: 70, w: 550, top: 84, base: 440 };
var frequencies = (c) => LEVELS.map((l) => c.scores.filter((s) => s.score === l).length);
function histogram(model, course, mode, { running = false, full = course, colouring = "rubric", theme = "dark", grow = null } = {}) {
  const { cats, final } = categoriesOf(model, course);
  const f = blank2();
  f.texts.push(title2(model));
  const room = HIST.base - HIST.top;
  const most = Math.max(1, ...categoriesOf(model, full).cats.flatMap(frequencies));
  const unit = (room - 24) / most;
  const placed = acrossByWeight(cats, HIST, mode === "overall" ? 0 : 14);
  const origins = originsOf(model, course);
  f.texts.push({ key: "hist-freq", x: HIST.x - 40, y: (HIST.top + HIST.base) / 2, text: "Frequency", size: 13, anchor: "middle", cls: "label label--strong", rotate: -90 });
  if (mode === "fill") {
    const every = Math.ceil(most / 6);
    for (let n = 0; n <= most; n += every) {
      f.texts.push({ key: `hist-tick-${n}`, x: HIST.x - 8, y: HIST.base - n * unit, text: String(n), size: 11, anchor: "end", cls: "label label--small" });
    }
  }
  if (mode === "overall") wholeArea(f, HIST);
  placed.forEach(({ c, box, inner }) => {
    if (mode !== "overall") openBin2(f, `hist-bin-${c.id}`, box, HIST.top, HIST.base, !c.scores.length);
    const slot = inner.w / LEVELS.length;
    const counts = frequencies(c);
    if (mode === "fill" && slot >= 9) {
      LEVELS.forEach((l) => f.texts.push({ key: `hist-lvl-${c.id}-${l}`, x: inner.x + (l + 0.5) * slot, y: HIST.base + 14, text: String(l), size: clamp2(slot * 0.8, 8, 12), anchor: "middle", cls: "label label--small" }));
    }
    const fillWith = mode === "overall" ? final : c.average;
    let y = HIST.base;
    LEVELS.forEach((l) => {
      const n = counts[l];
      const key = `hist-${c.id}-${l}`;
      if (mode === "fill") {
        const h2 = n * unit;
        const x = inner.x + l * slot + 1;
        if (colouring === "origin") {
          let top = HIST.base;
          origins.forEach((o, i) => {
            const k = c.scores.filter((s) => s.score === l && originId(model, s) === o.id).length;
            top -= k * unit;
            f.rects.push({ key: `${key}-${o.id}`, cls: `hist-bar ${originClass(model, i)}`, x, y: top, w: slot - 2, h: k * unit });
          });
        } else {
          f.rects.push({ key, cls: `hist-bar ${scoreClass(l, theme)}`, x, y: HIST.base - h2, w: slot - 2, h: h2 });
        }
        if (n) f.texts.push({ key: `hist-n-${c.id}-${l}`, x: x + (slot - 2) / 2, y: HIST.base - h2 - 9, text: String(n), size: clamp2(slot * 0.7, 8, 12), anchor: "middle", cls: "label on-dark" });
        if (grow && c.scores.some((s) => s.score === l && grow.ids.has(s.copyOf ?? s.key))) {
          f.texts.push(growBadge(`${c.id}-${l}`, x + (slot - 2) / 2, HIST.base - h2 - 28, grow.times, "label label--strong on-dark"));
        }
        return;
      }
      if (!c.scores.length) return;
      const h = n / c.scores.length * room;
      y -= h;
      f.rects.push({ key, cls: "hist-bar", x: box.x, y, w: box.w, h, fill: scoreFill(fillWith, theme) });
    });
    if (mode === "within" && c.average !== null) {
      f.texts.push(gradeIn(`hist-avg-${c.id}`, c.average, { x: box.x, w: box.w, y: HIST.top, h: room }, Math.min(averageSize2(c.weight / shares(cats).total), box.w / 2.4), onFill(theme)));
    }
    if (running && c.average !== null) {
      f.texts.push(label(`hist-run-lbl-${c.id}`, box.x + box.w / 2, HIST.top - 22, format(c.average), clamp2(box.w / 5, 11, 16)));
    }
  });
  if (mode === "overall" && final !== null) f.texts.push(gradeIn("hist-final", final, { x: HIST.x, w: HIST.w, y: HIST.top, h: room }, 56, onFill(theme)));
  return f;
}
var STACK = { x: 30, w: 580, top: 84, base: 466 };
var DROP = 60;
var HEADROOM = 32;
var LANDING = 22;
function bandsOf2(model, c) {
  const bands = /* @__PURE__ */ new Map();
  c.scores.forEach((s) => {
    const key = s.copyOf ?? s.key;
    if (bands.has(key)) bands.get(key).count++;
    else bands.set(key, { key, score: s.score, order: s.order, origin: originId(model, s), count: 1 });
  });
  return [...bands.values()].sort((a, b) => a.order - b.order);
}
function stacked(model, course, mode, { running = false, full = course, constant: constant3 = false, colouring = "rubric", theme = "dark", grow = null, arriving = null, landing = "full" } = {}) {
  const { cats, final } = categoriesOf(model, course);
  const index = originIndex(model, course);
  const f = blank2();
  f.texts.push(title2(model));
  const { total } = shares(cats);
  const room = STACK.base - STACK.top;
  const most = Math.max(1, ...categoriesOf(model, full).cats.map((c) => c.scores.length));
  const placed = acrossByWeight(cats, STACK, mode === "overall" ? 0 : 26);
  if (mode === "overall") wholeArea(f, STACK);
  placed.forEach(({ c, box }) => {
    const n = c.scores.length;
    if (mode !== "overall") openBin2(f, `stack-bin-${c.id}`, box, STACK.top, STACK.base, !n);
    const all = bandsOf2(model, c);
    const isNew = (b) => mode === "fill" && arriving?.has(b.key);
    const settled = all.filter((b) => !isNew(b));
    const landed = all.filter(isNew);
    const stackRoom = mode === "fill" && !constant3 && landing === "gap" ? room - HEADROOM : room;
    const unit = mode === "fill" && constant3 ? room / most : stackRoom / Math.max(1, sum3(settled.map((b) => b.count)));
    const landUnit = Math.min(unit, LANDING / Math.max(1, sum3(landed.map((b) => b.count))));
    let y = STACK.base;
    if (colouring === "origin") settled.sort((x, y2) => index.get(x.origin) - index.get(y2.origin) || x.order - y2.order);
    [...settled, ...landed].forEach((b) => {
      const h = b.count * (isNew(b) ? landUnit : unit);
      y -= h;
      const band = { key: `band-${b.key}`, x: box.x, y, w: box.w, h, start: { x: box.x, y: STACK.top - DROP - h, w: box.w, h } };
      const colour = `band ${colourOf(model, colouring, theme, b.score, index.get(b.origin))}`;
      if (mode === "fill") f.rects.push({ ...band, cls: colour });
      else f.rects.push({ ...band, cls: `${colour} band--melted`, fill: scoreFill(mode === "overall" ? final : c.average, theme) });
      if (grow?.ids.has(b.key)) f.texts.push(growBadge(b.key, box.x + box.w / 2, y + h / 2, grow.times));
    });
    if (c.average === null) return;
    if (mode === "within") f.texts.push(gradeIn(`stack-avg-${c.id}`, c.average, { x: box.x, w: box.w, y: STACK.top, h: room }, Math.min(averageSize2(c.weight / total), box.w / 2.4), onFill(theme)));
    if (running && mode === "fill") f.texts.push(label(`stack-run-${c.id}`, box.x + box.w / 2, STACK.top - 22, format(c.average), clamp2(box.w / 5, 11, 16)));
  });
  if (mode === "overall" && final !== null) f.texts.push(gradeIn("stack-final", final, { x: STACK.x, w: STACK.w, y: STACK.top, h: room }, 56, onFill(theme)));
  return f;
}
var PIE = { cx: 320, cy: 286, r: 170, gap: 10, ring: [182, 192], names: 204 };
var CENTRE = { x: PIE.cx, y: PIE.cy };
var ARC_POINTS = 24;
var FULL_TURN = 2 * Math.PI;
var polar = (r, a) => [CENTRE.x + r * Math.sin(a), CENTRE.y - r * Math.cos(a)];
var points = (pts) => pts.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join("L");
var circle = (x, y, r) => `M${x - r},${y}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`;
function parted(a0, a1, half) {
  const span = a1 - a0;
  const h = span < FULL_TURN - 1e-6 ? half : 0;
  const apexD = h ? h / Math.sin(span / 2) : 0;
  return { a0, a1, h, apexD, apex: polar(apexD, (a0 + a1) / 2) };
}
function within(slice, r, b02, b12) {
  const t = slice.h ? Math.asin(Math.min(1, slice.h / r)) : 0;
  const lo = Math.max(b02, slice.a0 + t);
  const hi = Math.min(b12, slice.a1 - t);
  return hi > lo ? [lo, hi] : [(lo + hi) / 2, (lo + hi) / 2];
}
var arcPoints = (r, [lo, hi]) => Array.from({ length: ARC_POINTS + 1 }, (_, i) => polar(r, lo + (hi - lo) * i / ARC_POINTS));
function piece(slice, r, b02, b12, inner = 0) {
  const rr = Math.max(r, slice.apexD + 1, inner + 1);
  const outer = arcPoints(rr, within(slice, rr, b02, b12));
  const base = inner > slice.apexD ? arcPoints(inner, within(slice, inner, b02, b12)).reverse() : Array.from({ length: ARC_POINTS + 1 }, () => slice.apex);
  return `M${points([...outer, ...base])}Z`;
}
var sliceArc = (slice, r) => `M${points(arcPoints(r, within(slice, r, slice.a0, slice.a1)))}`;
function pieAngles(cats) {
  const { total } = shares(cats);
  let a = 0;
  return cats.map((c) => {
    const a0 = a;
    a += FULL_TURN * c.weight / total;
    return { c, a0, a1: a };
  });
}
function ring(f, slices, averages = true) {
  const { total } = shares(slices.map((s) => s.c));
  slices.forEach(({ c, a0, a1 }, i) => {
    f.paths.push({ key: `ring-${c.id}`, cls: `ring ring--${i % 2}`, d: `M${points([...arcPoints(PIE.ring[1], [a0, a1]), ...arcPoints(PIE.ring[0], [a0, a1]).reverse()])}Z` });
    const mid = (a0 + a1) / 2;
    const [x, y] = polar(PIE.names, mid);
    const side = Math.sin(mid);
    const anchor = side > 0.25 ? "start" : side < -0.25 ? "end" : "middle";
    const up = Math.cos(mid);
    const top = up > 0.5 ? y - 18 : up < -0.5 ? y + 8 : y - 3;
    f.texts.push({ key: `ring-lbl-${c.id}`, x, y: top, text: `${c.name} \xB7 ${percent(c.weight / total)}`, size: 15, anchor, cls: "label" });
    if (averages && c.average !== null) {
      f.texts.push({ key: `ring-avg-${c.id}`, x, y: top + 17, text: `avg ${format(c.average)}`, size: 14, anchor, cls: "label label--strong" });
    }
    if (i < slices.length - 1) {
      const [hx, hy] = polar((PIE.ring[0] + PIE.ring[1]) / 2, a1);
      f.outlines.push({ key: `ring-handle-${i}`, cls: "ring-handle", d: circle(hx, hy, 6) });
    }
  });
}
function rose(model, course, mode, { colouring = "rubric", grow = null, hole = 0 } = {}) {
  const { cats, final } = categoriesOf(model, course);
  const f = blank2();
  f.texts.push(title2(model));
  const slices = pieAngles(cats);
  const radius = (score) => hole + (PIE.r - hole) * Math.max(score, 0.04) / SCORE_MAX;
  const byOrigin = colouring === "origin" && mode === "fill";
  const index = originIndex(model, course);
  const half = mode === "overall" ? 0 : PIE.gap / 2;
  slices.forEach(({ c, a0, a1 }) => {
    const n = c.scores.length;
    const slice = parted(a0, a1, half);
    for (let k = 1; k <= SCORE_MAX; k++) {
      f.outlines.push({ key: `rose-mark-${c.id}-${k}`, cls: k === SCORE_MAX ? "rose-rim" : "grade-mark", d: sliceArc(slice, radius(k)) });
    }
    if (!n) {
      f.paths.push({ key: `pie-empty-${c.id}`, cls: "slice", d: piece(slice, PIE.r, a0, a1, hole), hatch: true });
      return;
    }
    f.paths.push({ key: `rose-bg-${c.id}`, cls: "slice-bg", d: piece(slice, PIE.r, a0, a1, hole) });
    const scores = byOrigin ? [...c.scores].sort((a, b) => index.get(originId(model, a)) - index.get(originId(model, b)) || byArrival(a, b)) : c.scores;
    const pieces = [];
    scores.forEach((s) => {
      const last = pieces.at(-1);
      if (last && (s.copyOf ?? s.key) === (last.s.copyOf ?? last.s.key)) last.count++;
      else pieces.push({ s, count: 1 });
    });
    let at = 0;
    pieces.forEach(({ s, count }) => {
      const b02 = a0 + (a1 - a0) * at / n;
      at += count;
      const b12 = a0 + (a1 - a0) * at / n;
      const value = mode === "fill" ? s.score : mode === "within" ? c.average : final;
      const colour = `slice ${colourOf(model, colouring, "light", s.score, index.get(originId(model, s)))}`;
      const cls = mode === "fill" ? colour : `${colour} slice--melted`;
      f.paths.push({ key: `slice-${s.key}`, score: s.copyOf ?? s.key, cls, d: piece(slice, radius(value), b02, b12, hole), ...mode === "fill" ? {} : { fill: scoreFill(value, "light") } });
      if (grow?.ids.has(s.copyOf ?? s.key)) {
        const [x, y] = polar(hole ? (hole + radius(value)) / 2 : Math.max(radius(value) * 0.7, slice.apexD + 20), (b02 + b12) / 2);
        f.texts.push(growBadge(s.copyOf ?? s.key, x, y, grow.times));
      }
    });
  });
  if (mode === "overall" && final !== null) {
    f.texts.push(label("pie-final", PIE.cx, PIE.cy - radius(final) - 22, format(final), 32, { cls: "average", after: true }));
  }
  ring(f, slices, mode !== "overall");
  return f;
}
var variant = (draw, control, { colourings = false, themes = false, lands = false, ...extra } = {}) => ({
  control,
  lands,
  colourings,
  themes,
  theme: extra.theme,
  fill: (model, course, options) => draw(model, course, "fill", { ...options, ...extra }),
  within: (model, course, options) => draw(model, course, "within", { ...options, ...extra }),
  overall: (model, course, options) => [draw(model, course, "overall", { ...options, ...extra })]
});
var pieRing = { type: "ring", span: { top: PIE.cy - PIE.r, base: PIE.cy + PIE.r, across: { left: 30, right: VARIANT_VIEW.w - 30 } } };
var stackBar = { type: "bar", x: STACK.x, w: STACK.w, y: STACK.base, span: { top: STACK.top, base: STACK.base } };
var VARIANTS = {
  histogram: variant(histogram, { type: "bar", x: HIST.x, w: HIST.w, y: HIST.base + 22, span: { top: HIST.top, base: HIST.base } }, { colourings: true, themes: true }),
  stacked: variant(stacked, stackBar, { colourings: true, theme: "light", lands: true }),
  filling: variant(stacked, stackBar, { constant: true, themes: true }),
  donut: variant(rose, pieRing, { colourings: true, hole: PIE.r / SCORE_MAX })
};

// ../js/origin-key.js
var KEY = { bar: 18, labelX: 28, line: 24, gap: 12 };
var share = (v) => `${(v * 100).toFixed(1)}%`;
var esc = (text) => String(text).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
function describe(o) {
  const worths = o.applications.map((a) => a.share);
  const n = worths.length;
  const lo = Math.min(...worths);
  const hi = Math.max(...worths);
  return {
    name: o.name,
    share: `${Math.round(o.share * 100)}%`,
    fine: !n ? ["No applications yet"] : [
      `${n} application${n === 1 ? "" : "s"}`,
      n === 1 ? `worth ${share(hi)}` : `each worth ${share(lo)}${hi - lo > 5e-4 ? `\u2013${share(hi)}` : ""}, ${share(o.share / n)} on average`
    ]
  };
}
function spread(ideal, sizes, length) {
  const at = [...ideal];
  at.forEach((v, i) => {
    at[i] = Math.max(v, i ? at[i - 1] + (sizes[i - 1] + sizes[i]) / 2 : sizes[0] / 2);
  });
  for (let i = at.length - 1; i >= 0; i--) {
    at[i] = Math.min(at[i], i < at.length - 1 ? at[i + 1] - (sizes[i] + sizes[i + 1]) / 2 : length - sizes[i] / 2);
  }
  return at;
}
var LABEL = { char: 8.6, pad: 14, row: 40 };
function drawOriginKey(svg, model, course, { from, to, below = false, height, plain = false, tint = mellowFill, nameChars = Infinity, mirror = false, stacked: stacked2 = false }) {
  const keyBox = svg.getBoundingClientRect();
  if (!keyBox.width) return;
  const barX = mirror ? keyBox.width - KEY.bar : 0;
  const origins = contributions(model, course);
  const gaps = KEY.gap * Math.max(0, origins.filter((o) => o.share > 0).length - 1);
  const dir = below ? 1 : -1;
  const room = Math.max(0, Math.abs(to - from) - gaps);
  let at = from - dir * KEY.gap;
  const parts = origins.map((o, i) => {
    const len = room * o.share;
    if (len > 0) at += dir * KEY.gap;
    const start2 = dir > 0 ? at : at - len;
    at += dir * len;
    const said = describe(o);
    return { o, i, start: start2, len, said: { ...said, name: said.name.slice(0, nameChars), full: said.name } };
  });
  const segment = ({ o, i, start: start2, len }) => {
    let cut = dir > 0 ? start2 : start2 + len;
    const cuts = o.applications.slice(0, -1).map((a) => {
      cut += dir * room * a.share;
      return below ? `<line class="key__cut" x1="${cut}" x2="${cut}" y1="0" y2="${KEY.bar}"/>` : `<line class="key__cut" x1="${barX}" x2="${barX + KEY.bar}" y1="${cut}" y2="${cut}"/>`;
    }).join("");
    const fill = plain ? `class="key__plain" fill="${o.average === null ? "none" : tint(o.average)}"` : `class="origin-${model}--${i}"`;
    const rect = below ? `<rect ${fill} x="${start2}" y="0" width="${len}" height="${KEY.bar}"/>` : `<rect ${fill} x="${barX}" y="${start2}" width="${KEY.bar}" height="${len}"/>`;
    return rect + cuts;
  };
  let labels;
  if (below) {
    const widths = parts.map((p) => Math.max(p.said.name.length, p.said.share.length) * LABEL.char + LABEL.pad);
    const fits = widths.reduce((a, b) => a + b, 0) <= keyBox.width;
    const rows = fits ? [parts.map((_, n) => n)] : [parts.map((_, n) => n).filter((n) => n % 2 === 0), parts.map((_, n) => n).filter((n) => n % 2)];
    const centre = /* @__PURE__ */ new Map();
    rows.forEach((row, r) => {
      const xs = spread(row.map((n) => parts[n].start + parts[n].len / 2), row.map((n) => widths[n]), keyBox.width);
      row.forEach((n, k) => centre.set(n, { x: xs[k], y: KEY.bar + 22 + r * LABEL.row }));
    });
    const height2 = KEY.bar + 44 + (rows.length - 1) * LABEL.row;
    svg.style.height = `${height2}px`;
    svg.setAttribute("viewBox", `0 0 ${keyBox.width} ${height2}`);
    labels = (p, n) => `<text class="key__name" x="${centre.get(n).x}" y="${centre.get(n).y}" text-anchor="middle">${esc(p.said.name)}<tspan class="key__share" x="${centre.get(n).x}" dy="18">${p.said.share}</tspan></text>`;
  } else {
    svg.style.height = `${height}px`;
    svg.setAttribute("viewBox", `0 0 ${keyBox.width} ${height}`);
    const order = parts.map((_, n) => n).reverse();
    const line = stacked2 ? KEY.line + 14 : KEY.line;
    const ys = spread(order.map((n) => parts[n].start + parts[n].len / 2), order.map(() => line), height);
    const centre = new Map(order.map((n, k) => [n, ys[k]]));
    const nameX = mirror ? keyBox.width - KEY.labelX : KEY.labelX;
    const share2 = (p) => stacked2 ? `<tspan class="key__share" x="${nameX}" dy="14">${p.said.share}</tspan>` : ` <tspan class="key__share">${p.said.share}</tspan>`;
    labels = (p, n) => `<text class="key__name" x="${nameX}" y="${centre.get(n) - (stacked2 ? 7 : 0)}" dominant-baseline="middle" text-anchor="${mirror ? "end" : "start"}">${esc(p.said.name)}${share2(p)}</text>`;
  }
  svg.innerHTML = parts.map((p, n) => `<g class="from-${p.i}${p.o.share > 0 ? "" : " is-zero"}" data-origin="${p.i}" tabindex="0" aria-label="${esc(p.said.full)} ${p.said.share}">${segment(p)}${labels(p, n)}</g>`).join("");
}
function showTip(tip, holder, e, origin) {
  const said = describe(origin);
  const box = holder.getBoundingClientRect();
  const at = e.clientX !== void 0 ? e : e.target.getBoundingClientRect();
  tip.innerHTML = `<strong>${esc(said.name)} ${said.share}</strong><br>${said.fine.map(esc).join("<br>")}`;
  tip.style.left = `${(at.clientX ?? at.right) - box.left + 14}px`;
  tip.style.top = `${(at.clientY ?? at.top) - box.top + 14}px`;
  tip.hidden = false;
}

// ../js/shares.js
function assignmentShares(model, course) {
  if (model === "co") return contributions("co", course).map((o) => ({ name: o.name, share: o.share }));
  const total = course.assessmentTypes.reduce((sum4, t) => sum4 + t.weight, 0) || 1;
  return course.assessmentTypes.map((t) => ({ name: t.shortName, share: t.weight / total }));
}
function loShares(model, course) {
  if (model === "at") return contributions("at", course).map((o) => ({ name: o.name, share: o.share }));
  const outcomes = coModel(course).outcomes;
  const scored = outcomes.filter((o) => o.scores.length).reduce((sum4, o) => sum4 + o.weight, 0) || 1;
  return outcomes.flatMap((o) => o.los.map((lo) => ({ name: course.loShort[lo.id] ?? lo.id, share: lo.weight / scored })));
}

// src/grade-diagram.js
var MODELS = {
  at: { name: "Assessment Type Model", frame: assessmentTypeFrame, grade: (c) => assessmentTypeModel(c).final },
  co: { name: "CO Model", frame: coFrame, grade: (c) => coModel(c).final }
};
var STILL = { duration: 0, stagger: 0 };
function renderGradeDiagram(container, course, { models = ["at", "co"] } = {}) {
  const data = checkCourse(course);
  container.replaceChildren();
  const root2 = el("div", "grade-diagram");
  container.append(root2);
  const panels = models.map((model) => {
    if (!MODELS[model]) throw new Error(`Unknown model "${model}": use "at" or "co".`);
    return drawPanel(root2, model, data);
  });
  return {
    destroy() {
      panels.forEach((p) => p.destroy());
      container.replaceChildren();
    }
  };
}
async function loadGradeDiagram(container, url, options = {}) {
  const response = await fetch(url, options.fetch);
  if (!response.ok) throw new Error(`Couldn't fetch the course from ${url}: ${response.status}`);
  return renderGradeDiagram(container, await response.json(), options);
}
function drawPanel(root2, model, course) {
  const panel = el("section", "gd-panel");
  panel.dataset.model = model;
  panel.setAttribute("aria-label", MODELS[model].name);
  const side = el("div", "gd-side");
  const grade = MODELS[model].grade(course);
  const complete = course.sessions.every((s) => course.scores.some((x) => x.session === s.id));
  const chip = el("p", "gd-grade", format(grade));
  if (grade !== null) chip.style.background = mellowFill(grade);
  const preset = model === "at";
  side.append(
    el("p", "gd-name", MODELS[model].name),
    el("p", "gd-label", complete ? "Final grade" : "Present grade"),
    chip,
    worthList("Share of the grade from each LO/HC", loShares(model, course)),
    worthList("Share of the grade from each assignment", assignmentShares(model, course), preset)
  );
  if (preset) side.append(el("p", "gd-fine", "Assignment worth in AT model is preset."));
  const figure = el("div", "gd-figure");
  const bins = el("div", "gd-bins");
  const svg = svgEl("svg", "gd-diagram");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `${MODELS[model].name} filled with the course's scores`);
  bins.append(svg, sharesBar(model, course));
  const keyBox = el("div", "gd-key");
  const key = svgEl("svg", "origin-key");
  key.setAttribute("role", "img");
  key.setAttribute("aria-label", "Each origin's share of the grade: point at one to light up its scores");
  keyBox.append(key);
  const tip = el("p", "key-tip");
  tip.hidden = true;
  figure.append(bins, keyBox, tip);
  panel.append(side, figure);
  root2.append(panel);
  const chart = createChart(svg, TRY.view);
  chart.render({ ...MODELS[model].frame(course, "fill", { sandbox: true, sized: true }), ...STILL });
  const drawKey = () => {
    const box = svg.getBoundingClientRect();
    if (!box.width) return;
    const scale = Math.min(box.width / TRY.view.w, box.height / TRY.view.h);
    const top = box.height - TRY.view.h * scale;
    drawOriginKey(key, model, course, { from: top + TRY.span.base * scale, to: top + TRY.span.top * scale, height: box.height, plain: true, nameChars: 12, stacked: true });
    light2();
  };
  const resized = new ResizeObserver(drawKey);
  resized.observe(svg);
  let lit = null;
  function light2() {
    const ids = !lit ? /* @__PURE__ */ new Set() : lit.score ? /* @__PURE__ */ new Set([lit.score]) : scoresFrom(model, course, lit.origin);
    svg.classList.toggle("is-lighting", lit !== null);
    svg.querySelectorAll("g.token").forEach((g) => g.classList.toggle("is-lit", ids.has(g.__data__.copyOf ?? g.__data__.key)));
    const origin = lit?.origin;
    key.classList.toggle("is-lighting", origin !== void 0);
    key.querySelectorAll("[data-origin]").forEach((g) => g.classList.toggle("is-lit", Number(g.dataset.origin) === origin));
  }
  const point = (next) => {
    if (lit?.score === next?.score && lit?.origin === next?.origin) return;
    lit = next;
    light2();
  };
  svg.addEventListener("pointerover", (e) => {
    const band = e.target.closest?.("g.token");
    const id2 = band ? band.__data__.copyOf ?? band.__data__.key : null;
    point(id2 ? { score: id2 } : null);
  });
  svg.addEventListener("pointerleave", () => point(null));
  const pointKey = (e) => {
    const item = e.target.closest("[data-origin]");
    if (!item) return hideTip();
    const origin = Number(item.dataset.origin);
    point({ origin });
    showTip(tip, figure, e, contributions(model, course)[origin]);
  };
  const hideTip = () => {
    tip.hidden = true;
    point(null);
  };
  key.addEventListener("pointermove", pointKey);
  key.addEventListener("focusin", pointKey);
  key.addEventListener("pointerleave", hideTip);
  key.addEventListener("focusout", hideTip);
  return { destroy: () => resized.disconnect() };
}
function scoresFrom(model, course, origin) {
  const id2 = originsOf(model, course)[origin]?.id;
  const typeOf = new Map(course.sessions.map((s) => [s.id, s.type]));
  return new Set(course.scores.filter((s) => (model === "at" ? s.lo : typeOf.get(s.session)) === id2).map((s) => s.id));
}
function worthList(title3, rows, preset = false) {
  const box = el("div", "gd-worth");
  const list = el("ul", `gd-worth-list${preset ? " is-preset" : ""}`);
  rows.forEach(({ name, share: share2 }) => {
    const item = el("li", share2 > 0 ? "" : "is-zero");
    const label2 = el("span", "gd-worth-name", name);
    label2.title = name;
    item.append(label2, el("span", "", `${Math.round(share2 * 100)}%`));
    list.append(item);
  });
  box.append(el("p", `gd-worth-title${preset ? " is-preset" : ""}`, title3), list);
  return box;
}
function sharesBar(model, course) {
  const result = model === "co" ? coModel(course).outcomes : assessmentTypeModel(course).types;
  const all = result.reduce((a, c) => a + c.weight, 0) || 1;
  const bar = el("div", "gd-shares");
  bar.setAttribute("role", "list");
  bar.setAttribute("aria-label", "Each category's share of the grade");
  let at = 0;
  result.forEach((c, i) => {
    const share2 = c.weight / all;
    const name = model === "co" ? c.name : c.shortName;
    const segment = el("div", `gd-segment gd-segment--${i % 2}${share2 < 0.12 ? " is-narrow" : ""}${c.scores.length ? "" : " is-empty"}`);
    segment.setAttribute("role", "listitem");
    segment.title = `${name}: ${percent(c.weight)}`;
    Object.assign(segment.style, { left: `${at * 100}%`, width: `${share2 * 100}%` });
    segment.append(el("span", "gd-segment-name", name), el("span", "gd-segment-percent", percent(c.weight)));
    bar.append(segment);
    at += share2;
  });
  return bar;
}
function checkCourse(course) {
  const fail = (why) => {
    throw new Error(`Grade diagram: ${why}`);
  };
  if (!course || typeof course !== "object") fail("the course must be an object.");
  for (const key of ["sessions", "scores", "assessmentTypes", "outcomes"]) {
    if (!Array.isArray(course[key])) fail(`the course has no "${key}" list.`);
  }
  const types = new Set(course.assessmentTypes.map((t) => t.id));
  const sessions = new Set(course.sessions.map((s) => s.id));
  course.sessions.forEach((s) => types.has(s.type) || fail(`session "${s.id}" has type "${s.type}", which isn't in assessmentTypes.`));
  course.scores.forEach((s) => {
    if (!sessions.has(s.session)) fail(`score "${s.id}" is in session "${s.session}", which isn't in sessions.`);
    if (!Number.isFinite(s.score) || s.score < 0 || s.score > 5) fail(`score "${s.id}" must be a number from 0 to 5.`);
  });
  course.assessmentTypes.forEach((t) => Number.isFinite(t.weight) || fail(`assessment type "${t.id}" has no weight.`));
  course.outcomes.forEach((o) => {
    if (!Number.isFinite(o.weight)) fail(`outcome "${o.id}" has no weight.`);
    if (!Array.isArray(o.los)) fail(`outcome "${o.id}" has no "los" list.`);
  });
  return {
    ...course,
    groups: course.groups ?? [],
    loShort: course.loShort ?? {},
    assessmentTypes: course.assessmentTypes.map((t) => ({ multiplier: 1, shortName: t.name, ...t }))
  };
}
function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== void 0) node.textContent = text;
  return node;
}
var svgEl = (tag, cls) => {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  if (cls) node.setAttribute("class", cls);
  return node;
};
export {
  checkCourse,
  loadGradeDiagram,
  renderGradeDiagram
};
