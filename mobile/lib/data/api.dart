import 'dart:convert';
import 'package:http/http.dart' as http;
import 'models.dart';

class ApiException implements Exception {
  ApiException(this.message, this.status);
  final String message;
  final int status;
  @override
  String toString() => message;
}

/// Vadolli REST API müştərisi. http.Client inject edilir ki, testlərdə MockClient istifadə olunsun.
class VadolliApi {
  VadolliApi({required this.baseUrl, http.Client? client}) : _http = client ?? http.Client();

  final String baseUrl;
  final http.Client _http;
  String? token;

  String? assetUrl(String? path) => path == null ? null : (path.startsWith('data:') ? path : '$baseUrl$path');

  Future<dynamic> _send(String method, String path, {Object? body, Map<String, String>? query}) async {
    final uri = Uri.parse('$baseUrl/api$path').replace(queryParameters: query);
    final req = http.Request(method, uri);
    if (token != null) req.headers['Authorization'] = 'Bearer $token';
    if (body != null) {
      req.headers['Content-Type'] = 'application/json';
      req.body = jsonEncode(body);
    }
    http.Response res;
    try {
      res = await http.Response.fromStream(await _http.send(req)).timeout(const Duration(seconds: 30));
    } catch (_) {
      throw ApiException('Serverə qoşulmaq alınmadı. İnternet bağlantını yoxla.', 0);
    }
    if (res.statusCode == 204) return null;
    final data = res.body.isEmpty ? null : jsonDecode(utf8.decode(res.bodyBytes));
    if (res.statusCode >= 400) {
      final msg = data is Map && data['error'] is String ? data['error'] as String : 'Sorğu alınmadı.';
      throw ApiException(msg, res.statusCode);
    }
    return data;
  }

  Future<Meta> meta() async => Meta.fromJson(await _send('GET', '/meta') as Map<String, dynamic>);

  Future<AppUser> me() async => AppUser.fromJson(await _send('GET', '/auth/me') as Map<String, dynamic>);

  Future<(String, AppUser)> authenticate({required bool register, required String username, required String password}) async {
    final r = await _send('POST', register ? '/auth/register' : '/auth/login',
        body: {'username': username, 'password': password}) as Map<String, dynamic>;
    return (r['accessToken'] as String, AppUser.fromJson(r['user'] as Map<String, dynamic>));
  }

  Future<(String, AppUser)> social(String provider, String idToken) async {
    final r = await _send('POST', '/auth/$provider', body: {'idToken': idToken}) as Map<String, dynamic>;
    return (r['accessToken'] as String, AppUser.fromJson(r['user'] as Map<String, dynamic>));
  }

  Future<List<Offer>> offers({String? q, String? category, String? sub, String? kind, double? maxPrice, String sort = 'recent', int limit = 500}) async {
    final query = <String, String>{'sort': sort, 'limit': '$limit'};
    if (sub != null) query['sub'] = sub;
    if (q != null && q.trim().isNotEmpty) query['q'] = q.trim();
    if (category != null) query['category'] = category;
    if (kind != null) query['kind'] = kind;
    if (maxPrice != null) query['maxPrice'] = maxPrice.toString();
    final r = await _send('GET', '/offers', query: query) as Map<String, dynamic>;
    return (r['items'] as List).map((e) => Offer.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<Offer> offer(String id) async => Offer.fromJson(await _send('GET', '/offers/$id') as Map<String, dynamic>);

  Future<List<Offer>> mine() async =>
      (await _send('GET', '/offers/mine') as List).map((e) => Offer.fromJson(e as Map<String, dynamic>)).toList();

  Future<Comparison> compare(String id) async =>
      Comparison.fromJson(await _send('GET', '/offers/$id/compare') as Map<String, dynamic>);

  Future<Offer> createOffer(Map<String, Object?> body) async =>
      Offer.fromJson(await _send('POST', '/offers', body: body) as Map<String, dynamic>);

  Future<void> deleteOffer(String id) => _send('DELETE', '/offers/$id');

  Future<void> report(String id, String category, String detail) =>
      _send('POST', '/offers/$id/reports', body: {'category': category, 'detail': detail});

  Future<List<Offer>> queue() async =>
      (await _send('GET', '/moderation/queue') as List).map((e) => Offer.fromJson(e as Map<String, dynamic>)).toList();

  Future<List<ReviewEntry>> history() async =>
      (await _send('GET', '/moderation/history') as List).map((e) => ReviewEntry.fromJson(e as Map<String, dynamic>)).toList();

  Future<void> decide(String id, String decision, String reason) =>
      _send('POST', '/moderation/offers/$id/decision', body: {'decision': decision, 'reason': reason});

  Future<List<ReportItem>> reports() async =>
      (await _send('GET', '/moderation/reports') as List).map((e) => ReportItem.fromJson(e as Map<String, dynamic>)).toList();

  Future<void> decideReport(String id, String decision) =>
      _send('POST', '/moderation/reports/$id/decision', body: {'decision': decision});
}
