import 'package:flutter/services.dart' show rootBundle;
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'app.dart';
import 'config.dart';
import 'data/api.dart';
import 'data/app_state.dart';
import 'data/demo_backend.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final prefs = await SharedPreferences.getInstance();
  final api = kDemoMode
      ? VadolliApi(baseUrl: 'http://demo', client: DemoBackend(await rootBundle.loadString('assets/istanbul_catalog.json')).client)
      : VadolliApi(baseUrl: kApiUrl);
  final state = AppState(api, prefs);
  runApp(VadolliApp(state: state));
  await state.init();
}
